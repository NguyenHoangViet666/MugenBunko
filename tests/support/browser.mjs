import fs from 'node:fs';

const candidates = [
    process.env.UPGRADE_BROWSER_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/opt/pw-browsers/chromium',
];

/** Trình duyệt nhân Chromium đầu tiên có trên máy; đặt UPGRADE_BROWSER_PATH để tự chọn. */
export function browserPath() {
    const found = candidates.find(candidate => candidate && fs.existsSync(candidate));
    if (!found) throw new Error('Không tìm thấy Edge, Chrome hoặc Chromium. Đặt UPGRADE_BROWSER_PATH tới file chạy của trình duyệt.');
    return found;
}

/** Máy chủ CI không có chuột, nên phải khai báo để các media query hover/pointer giống máy bàn. */
export const desktopPointer = '--blink-settings=primaryPointerType=4,availablePointerTypes=4,primaryHoverType=2,availableHoverTypes=2';

/** Màn mở đầu giữ #root ở trạng thái inert; chỉ tương tác sau khi nó biến mất. */
export const startupFinished = "!document.querySelector('#startup-preloader')";
