// Điều khiển trình duyệt nhân Chromium qua CDP cho các bài kiểm tra giao diện.
// Mỗi bài gọi withBrowser(...) rồi mở trang bằng open(...); dọn dẹp do file này lo.
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { startFixture } from '../../server/dist/tests/fixture.js';

const candidates = [
    process.env.UPGRADE_BROWSER_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/opt/pw-browsers/chromium',
];
function browserPath() {
    const found = candidates.find(candidate => candidate && existsSync(candidate));
    if (!found) throw new Error('Không tìm thấy Edge, Chrome hoặc Chromium. Đặt UPGRADE_BROWSER_PATH tới file chạy của trình duyệt.');
    return found;
}

const flags = [
    '--headless=new', '--disable-gpu', '--disable-extensions', '--no-sandbox', '--no-first-run', '--disable-background-networking', '--remote-debugging-port=0',
    // Máy chủ CI không có chuột, nên phải khai báo để media query hover/pointer giống máy bàn.
    '--blink-settings=primaryPointerType=4,availablePointerTypes=4,primaryHoverType=2,availableHoverTypes=2',
];
// Màn mở đầu giữ #root ở trạng thái inert; chỉ tương tác sau khi nó biến mất.
const startupFinished = "!document.querySelector('#startup-preloader')";
const keyCodes = { Enter: 13, Escape: 27, Tab: 9, ArrowDown: 40, k: 75 };

export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
export async function until(work, message, timeout = 30000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) { const value = await work(); if (value) return value; await sleep(100); }
    throw new Error(message);
}
const opened = socket => new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true });
});

/**
 * @param {{ artifacts: string, fixture?: object }} options `artifacts` là thư mục con chứa ảnh chụp.
 * @param {(tools: { fixture, open, requests: string[], failures: object[] }) => Promise<void>} work
 */
export async function withBrowser({ artifacts, fixture: fixtureOptions }, work) {
    const fixture = await startFixture(fixtureOptions);
    const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'mugenbunko-browser-'));
    const pending = new Map(); const pages = new Set();
    const exceptions = []; const requests = []; const failures = [];
    let browser; let root; let port; let nextId = 0;

    const onMessage = event => {
        const { id, method, params, error, result } = JSON.parse(event.data);
        if (method === 'Runtime.exceptionThrown') exceptions.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text);
        if (method === 'Network.requestWillBeSent' && params.request.url.includes('/api/')) requests.push(params.request.url);
        if (method === 'Network.responseReceived' && params.response.status >= 400) failures.push({ url: params.response.url, status: params.response.status });
        const task = pending.get(id); if (!task) return;
        clearTimeout(task.timer); pending.delete(id);
        if (error) task.reject(new Error(error.message)); else task.resolve(result);
    };
    const call = (socket, method, params = {}) => new Promise((resolve, reject) => {
        const id = ++nextId;
        const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 30000);
        pending.set(id, { resolve, reject, timer });
        socket.send(JSON.stringify({ id, method, params }));
    });

    /**
     * Mở một trang trong ngữ cảnh trình duyệt riêng. Mặc định đăng nhập bằng tài khoản mẫu.
     * Tuỳ chọn: guest, user, width, height, reducedMotion, storage (localStorage), script (chạy trước trang), before(page).
     */
    async function open(route, { guest = false, user = fixture.user, width = 1440, height = 1000, reducedMotion = false, storage = {}, script = '', before } = {}) {
        const { browserContextId } = await call(root, 'Target.createBrowserContext');
        const { targetId } = await call(root, 'Target.createTarget', { url: 'about:blank', browserContextId });
        const target = await until(async () => {
            const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
            return targets.find(item => item.id === targetId && item.webSocketDebuggerUrl);
        }, 'Page debugging socket was not created');
        const socket = new WebSocket(target.webSocketDebuggerUrl);
        await opened(socket); socket.addEventListener('message', onMessage);
        const send = (method, params) => call(socket, method, params);
        const held = new Set();
        socket.addEventListener('message', event => {
            const { method, params } = JSON.parse(event.data);
            if (method === 'Fetch.requestPaused') held.add(params.requestId);
        });

        const page = {
            send,
            async eval(expression) {
                const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
                if (exceptionDetails) throw new Error(`${exceptionDetails.text}: ${exceptionDetails.exception?.description || ''}`);
                return result.value;
            },
            until: (expression, message, timeout) => until(() => page.eval(expression), message, timeout).catch(async error => {
                const content = await page.eval('location.href+"\\n"+document.body.innerText.slice(0,1200)').catch(() => 'Trang không phản hồi');
                throw new Error(`${error.message}\n${content}\nLỗi trên trang: ${JSON.stringify(exceptions)}`, { cause: error });
            }),
            wait: selector => page.until(`${startupFinished}&&Boolean(document.querySelector(${JSON.stringify(selector)}))`, `Missing ${selector}`),
            text: value => page.until(`(document.body?.innerText||'').includes(${JSON.stringify(value)})`, `Missing text: ${value}`),
            /** Bấm nút, link hoặc ô đánh dấu có đúng chữ (hoặc aria-label) này; khi có hộp thoại thì chỉ tìm trong hộp thoại trên cùng. */
            click: (label, within) => page.until(`(()=>{
                const visible=e=>e.getClientRects().length>0;
                const scope=${within ? `document.querySelector(${JSON.stringify(within)})` : "[...document.querySelectorAll('[aria-modal=true]')].filter(visible).at(-1)||document"};
                const item=[...(scope?.querySelectorAll('button,a,[role=button],[role=link],[role=tab],[role=radio],[role=checkbox],input[type=checkbox]')||[])].find(e=>visible(e)&&(e.textContent.trim()===${JSON.stringify(label)}||e.getAttribute('aria-label')===${JSON.stringify(label)}));
                if(!item||item.disabled||item.getAttribute('aria-disabled')==='true')return false;
                item.click();return true;})()`, `Missing enabled button: ${label}`),
            /** Chạm ngón tay vào giữa một phần tử; iframe cách ly chỉ nhận con trỏ bằng cú chạm thật. */
            tap: async selector => {
                await page.wait(selector);
                await send('Emulation.setTouchEmulationEnabled', { enabled: true }); await sleep(200);
                const [x, y] = await page.eval(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];})()`);
                await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
                await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            },
            press: async (key, { shift = false, ctrl = false } = {}) => {
                const event = { key, code: key.length === 1 ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: keyCodes[key], modifiers: (shift ? 8 : 0) + (ctrl ? 2 : 0) };
                await send('Input.dispatchKeyEvent', { type: 'keyDown', ...event, ...(key === 'Enter' ? { text: '\r', unmodifiedText: '\r' } : {}) });
                await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
            },
            /** Điền ô nhập, ô chọn. Nhận bộ chọn CSS, hoặc { label } để tìm theo nhãn. */
            set: (field, value) => page.eval(`(()=>{
                const element=${typeof field === 'string' ? `document.querySelector(${JSON.stringify(field)})`
                    : `(()=>{const name=${JSON.stringify(field.label)};const label=[...document.querySelectorAll('label')].find(e=>[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim()===name);return label?.querySelector('input,textarea,select')||(label?.htmlFor&&document.getElementById(label.htmlFor))||document.querySelector('[aria-label='+JSON.stringify(name)+']')})()`};
                if(!element)throw Error('Missing field: '+${JSON.stringify(typeof field === 'string' ? field : field.label)});
                const proto={SELECT:HTMLSelectElement,TEXTAREA:HTMLTextAreaElement}[element.tagName]||HTMLInputElement;
                Object.getOwnPropertyDescriptor(proto.prototype,'value').set.call(element,${JSON.stringify(String(value))});
                element.dispatchEvent(new Event(element.tagName==='SELECT'?'change':'input',{bubbles:true}));return true;})()`),
            /** Trả lời hộp xác nhận của trang. */
            async confirm(agree = true) {
                await page.wait('#confirmation-message');
                await page.click(agree ? 'Đồng ý' : 'Hủy bỏ');
                await page.until("!document.querySelector('#confirmation-message')", 'Confirmation did not close');
            },
            path: () => page.eval('location.pathname+location.search'),
            waitPath: value => page.until(`location.pathname+location.search===${JSON.stringify(value)}`, `Expected address ${value}`),
            /** Đổi địa chỉ ngay trong trang, không tải lại. */
            visit: route => page.eval(`history.pushState({},'',${JSON.stringify(route)});dispatchEvent(new PopStateEvent('popstate'));true`),
            reload: () => send('Page.reload'),
            block: (...urls) => send('Network.setBlockedURLs', { urls: urls.map(url => url.startsWith('/') ? fixture.url + url : url) }),
            unblock: () => send('Network.setBlockedURLs', { urls: [] }),
            /** Giữ các yêu cầu khớp mẫu ở trạng thái chờ cho tới khi gọi release(). */
            hold: pattern => send('Fetch.enable', { patterns: [{ urlPattern: pattern, requestStage: 'Request' }] }),
            async release() {
                for (const requestId of held) await send('Fetch.continueRequest', { requestId }).catch(() => {});
                held.clear(); await send('Fetch.disable');
            },
            resize: async (nextWidth, nextHeight = 1000) => {
                await send('Emulation.setDeviceMetricsOverride', { width: nextWidth, height: nextHeight, deviceScaleFactor: 1, mobile: nextWidth <= 768 });
                await sleep(150);
            },
            motion: preference => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: preference }] }),
            theme: name => page.eval(`document.body.className='theme-${name}';true`),
            scrollTo: top => page.eval(`window.scrollTo({top:${top},behavior:'instant'});true`),
            /** Nút, link, ô nhập nằm ngoài mép màn hình trong vùng đã chọn. */
            clipped: selector => page.eval(`[...document.querySelectorAll(${JSON.stringify(selector)})].filter(e=>e.getClientRects().length).map(e=>({name:e.getAttribute('aria-label')||e.id||e.textContent.trim()||e.className,rect:e.getBoundingClientRect()})).filter(e=>e.rect.width&&(e.rect.left<-.5||e.rect.right>innerWidth+.5)).map(e=>e.name)`),
            overflows: () => page.eval('document.documentElement.scrollWidth>innerWidth+1'),
            async shot(name, clip) {
                await sleep(400);
                const directory = path.join(fixture.root, 'artifacts', artifacts); await fs.mkdir(directory, { recursive: true });
                const { data } = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { scale: 1, ...clip } } : {}) });
                await fs.writeFile(path.join(directory, `${name}.png`), Buffer.from(data, 'base64'));
            },
            async close() {
                pages.delete(page);
                await call(root, 'Target.disposeBrowserContext', { browserContextId });
                socket.close();
            },
        };
        pages.add(page);

        await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
        await page.resize(width, height);
        await page.motion(reducedMotion ? 'reduce' : 'no-preference');
        const saved = { ...(guest ? {} : { mugen_session: JSON.stringify(user) }), ...storage };
        await send('Page.addScriptToEvaluateOnNewDocument', { source: `if(window.top===window){${Object.entries(saved).map(([key, value]) => `localStorage.setItem(${JSON.stringify(key)},${JSON.stringify(value)});`).join('')}${script}}` });
        if (!guest) await send('Network.setCookie', { name: 'mugen_auth', value: fixture.token(user.id), url: fixture.url, httpOnly: true, sameSite: 'Lax' });
        await send('Page.bringToFront'); await send('Emulation.setFocusEmulationEnabled', { enabled: true });
        await before?.(page);
        await send('Page.navigate', { url: fixture.url + route });
        return page;
    }

    try {
        let spawnError;
        browser = spawn(browserPath(), [...flags, `--user-data-dir=${profile}`], { windowsHide: true, stdio: 'ignore' });
        browser.on('error', error => { spawnError = error; });
        port = await until(async () => {
            if (spawnError) throw spawnError;
            try { return (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; } catch { return null; }
        }, 'Headless browser did not start');
        const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
        root = new WebSocket(version.webSocketDebuggerUrl);
        await opened(root); root.addEventListener('message', onMessage);

        await work({ fixture, open, requests, failures });
        if (exceptions.length) throw new Error(`Browser runtime exceptions:\n${exceptions.join('\n')}`);
    } catch (error) {
        for (const page of pages) console.error('TRANG ĐANG MỞ:', await page.eval('location.href+"\\n"+document.body.innerText.slice(0,1500)').catch(() => 'không phản hồi'));
        if (failures.length) console.error('YÊU CẦU LỖI:', failures.slice(-8));
        throw error;
    } finally {
        if (root?.readyState === WebSocket.OPEN) await call(root, 'Browser.close').catch(() => {});
        root?.close();
        for (const task of pending.values()) { clearTimeout(task.timer); task.reject(new Error('Browser closed')); }
        if (browser && browser.exitCode === null) { browser.kill(); await sleep(500); }
        await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
        await fixture.close();
    }
}

/** Phiên đăng nhập mà app điện thoại từng lưu; app tự đổi sang cookie ở lần mở đầu. */
export const mobileSession = (fixture, user) => ({ mugen_session: JSON.stringify(user), mugen_mobile_token: fixture.token(user.id) });

/** Đóng gói app Expo cho trình duyệt, trỏ vào máy chủ của bài kiểm tra. */
export async function exportMobileApp(apiUrl) {
    await new Promise((resolve, reject) => {
        const build = spawn(process.execPath, ['node_modules/expo/bin/cli', 'export', '--platform', 'web', '--max-workers', '2', '--clear'],
            { cwd: path.resolve('mobile'), env: { ...process.env, EXPO_PUBLIC_API_URL: apiUrl }, windowsHide: true, stdio: 'inherit' });
        build.on('error', reject); build.on('exit', code => code === 0 ? resolve() : reject(new Error(`Expo export failed: ${code}`)));
    });
    const directory = path.resolve('mobile/dist/_expo/static/js/web');
    const bundles = (await fs.readdir(directory)).filter(name => name.endsWith('.js'));
    const sources = await Promise.all(bundles.map(name => fs.readFile(path.join(directory, name), 'utf8')));
    if (!sources.some(source => source.includes(apiUrl))) throw new Error('Export did not embed the current test API URL');
}
