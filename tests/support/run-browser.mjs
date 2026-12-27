// Chạy mọi bài kiểm tra trình duyệt của web, hai bài một lúc, rồi tóm tắt.
// Chỉ chạy vài bài: npm run test:browser -- header navigation
// Kiểm tra app điện thoại: npm run test:mobile:browser
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';

const directory = new URL('../', import.meta.url);
const mobile = process.argv.includes('--mobile');
const prefix = mobile ? 'mobile-ui-' : 'browser-';
const wanted = process.argv.slice(2).filter(name => name !== '--mobile');
const files = (await fs.readdir(directory)).filter(name => name.startsWith(prefix) && name.endsWith('.mjs'))
    .filter(name => !wanted.length || wanted.includes(name.slice(prefix.length, -4))).sort();
if (!files.length) { console.error('Không có bài kiểm tra nào khớp.'); process.exit(1); }
// Các bài của app cùng ghi vào mobile/dist nên phải chạy lần lượt.
const workers = mobile ? 1 : Number(process.env.BROWSER_TEST_WORKERS || 2);
const failed = [];

const run = name => new Promise(resolve => {
    const started = Date.now(); let output = '';
    const child = spawn(process.execPath, [`tests/${name}`], { cwd: new URL('../', directory), windowsHide: true });
    child.stdout.on('data', chunk => { output += chunk; }); child.stderr.on('data', chunk => { output += chunk; });
    child.on('close', code => {
        console.log(`${code ? 'RỚT' : 'ĐẠT'} ${name} (${Math.round((Date.now() - started) / 1000)}s)`);
        if (code) { failed.push(name); console.log(output.split('\n').slice(-60).join('\n')); }
        resolve();
    });
});
await Promise.all(Array.from({ length: workers }, async () => { while (files.length) await run(files.shift()); }));
if (failed.length) { console.error(`Rớt ${failed.length} bài: ${failed.join(', ')}`); process.exitCode = 1; }
