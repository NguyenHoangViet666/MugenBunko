// Chạy mọi bài kiểm tra trình duyệt của web, hai bài một lúc, rồi tóm tắt.
// Chỉ chạy vài bài: node tests/support/run-browser.mjs header navigation
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';

const directory = new URL('../', import.meta.url);
const wanted = process.argv.slice(2);
const files = (await fs.readdir(directory)).filter(name => /^browser-.+\.mjs$/.test(name))
    .filter(name => !wanted.length || wanted.includes(name.slice(8, -4))).sort();
const workers = Number(process.env.BROWSER_TEST_WORKERS || 2);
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
