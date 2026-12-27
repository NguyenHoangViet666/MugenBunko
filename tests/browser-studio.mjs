import assert from 'node:assert/strict';
import { withBrowser, sleep, until } from './support/browser.mjs';

await withBrowser({ artifacts: 'studio' }, async ({ fixture, open }) => {
    await fixture.db.query(`INSERT INTO chapters (id, novel_id, volume_name, title, content, status, scheduled_release, sort_order) VALUES
        (4, 1, 'Tập 02', 'Chương nháp Studio', '<p>Bản nháp ban đầu</p>', 'draft', NULL, 4),
        (5, 1, 'Tập 02', 'Chương có lịch Studio', '<p>Bản đã được duyệt</p>', 'scheduled', CURRENT_TIMESTAMP + INTERVAL 1 DAY, 5)`);
    const studio = await open('/studio');
    const editable = () => studio.until("document.querySelector('.studio-content')?.contentEditable === 'true' && !document.querySelector('.studio-content').getAttribute('aria-busy')?.includes('true')", 'Chapter did not become editable');
    const openChapter = async text => {
        await studio.eval(`(() => { const button = [...document.querySelectorAll('.studio-chapter-select')].find(b => b.textContent.includes(${JSON.stringify(text)})); if (!button) throw Error('Missing chapter'); button.click(); return true; })()`);
        await editable();
    };
    const typeContent = content => studio.eval(`(() => { const editor = document.querySelector('.studio-content'); editor.innerHTML = ${JSON.stringify(content)}; editor.dispatchEvent(new Event('input', {bubbles:true})); return true; })()`);
    const ctrlS = () => studio.eval("window.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true,bubbles:true,cancelable:true}));true");
    await studio.wait('.studio-novel-select');
    await studio.eval("document.querySelector('.studio-novel-select').click();true");
    await studio.wait('.studio-chapter-select');
    await openChapter('Một lá thư');
    await typeContent('<p>Bản sửa đang viết chưa công khai.</p>');
    await studio.eval(`window.originalStudioEditor = document.querySelector('.studio-content');
        window.originalStudioEditor.focus(); const range = document.createRange(); range.setStart(window.originalStudioEditor.firstChild.firstChild, 3); range.setEnd(window.originalStudioEditor.firstChild.firstChild, 6);
        window.getSelection().removeAllRanges(); window.getSelection().addRange(range); window.originalStudioSelection = window.getSelection().toString(); true`);
    await studio.click('Xem trước'); await studio.wait('.studio-reader-preview');
    assert.match(await studio.eval("document.querySelector('.studio-reader-preview').textContent"), /chưa công khai/);
    await studio.click('Tiếp tục viết');
    assert.equal(await studio.eval('window.originalStudioEditor === document.querySelector(".studio-content")'), true);
    await studio.until('window.getSelection().toString() === window.originalStudioSelection', 'Preview did not restore text selection');
    await ctrlS();
    assert.doesNotMatch((await fixture.db.query('SELECT content FROM chapters WHERE id=1'))[0].content, /chưa công khai/);
    await openChapter('Khu vườn'); await openChapter('Một lá thư');
    assert.match(await studio.eval("document.querySelector('.studio-content').textContent"), /chưa công khai/);
    console.log('PASS: preview preserves the editor; published edits stay local and survive chapter switches');

    await studio.block('/api/chapters');
    await studio.click('Cập nhật chương'); await studio.wait('.studio-error');
    assert.match(await studio.eval("document.querySelector('.studio-content').textContent"), /chưa công khai/);
    assert.ok(await studio.eval("localStorage.getItem('mugen_studio_draft_2_1')"));
    await studio.unblock();
    await studio.click('Cập nhật chương');
    await until(async () => (await fixture.db.query('SELECT content FROM chapters WHERE id=1'))[0].content.includes('chưa công khai'), 'Published update did not persist');
    assert.equal((await fixture.db.query('SELECT status FROM chapters WHERE id=1'))[0].status, 'published');
    await studio.until("!document.querySelector('.studio-error')", 'Successful save did not clear error');
    console.log('PASS: failed publication keeps input and backup; retry updates the live chapter without hiding it');

    await openChapter('Chương nháp Studio');
    await typeContent('<p>Nội dung lưu bằng bàn phím.</p>'); await ctrlS();
    await until(async () => (await fixture.db.query('SELECT content FROM chapters WHERE id=4'))[0].content.includes('bàn phím'), 'Ctrl+S did not save draft');
    await studio.until("!document.querySelector('.studio-unsaved')", 'Draft did not show saved status');
    await typeContent('<p>Bản trên máy trước khi tải lại.</p>');
    await studio.eval("window.dispatchEvent(new Event('pagehide'));true");
    await studio.reload();
    await studio.until("document.querySelector('.studio-content')?.textContent.includes('trước khi tải lại')", 'Reload did not restore local draft');
    await studio.visit('/studio');
    await studio.wait('.studio-editor-empty');
    await studio.click('Tiếp tục bản thảo gần nhất');
    await studio.until("document.querySelector('.studio-content')?.textContent.includes('trước khi tải lại')", 'Resuming the latest manuscript lost the local draft');
    await studio.waitPath('/studio?novel=1&chapter=4'); await editable();
    await studio.eval("document.querySelector('.studio-content').focus();document.execCommand('insertText',false,' Phần còn lại.');true");
    console.log('PASS: keyboard save persists to MySQL and a reload recovers the unsaved local draft');

    // A second tab/device changes the server while this editor keeps its original baseline.
    await fixture.db.query("UPDATE chapters SET content='<p>Thay đổi từ tab khác</p>' WHERE id=4");
    await studio.click('Lưu nháp'); await studio.wait('.studio-error');
    assert.match((await fixture.db.query('SELECT content FROM chapters WHERE id=4'))[0].content, /tab khác/);
    await studio.click('Tải lại để đối chiếu'); await studio.wait('.studio-recovery');
    await studio.click('Tiếp tục bản trên máy'); await studio.click('Lưu nháp');
    await until(async () => (await fixture.db.query('SELECT content FROM chapters WHERE id=4'))[0].content.includes('trước khi tải lại'), 'Conflict resolution did not preserve chosen draft');
    await studio.until("!document.querySelector('.studio-unsaved')", 'Resolved draft not saved');
    console.log('PASS: stale writes are rejected and the author can explicitly continue the recovered local draft');

    await studio.eval(`window.originalStudioFetch = window.fetch; window.fetch = async (...args) => {
        if (String(args[0]).endsWith('/api/chapters') && args[1]?.method === 'POST') await new Promise(resolve => setTimeout(resolve, 650));
        return window.originalStudioFetch(...args);
    };true`);
    await typeContent('<p>Bản gửi đi trước.</p>'); await ctrlS();
    await typeContent('<p>Phần gõ thêm trong khi đang lưu.</p>');
    await until(async () => (await fixture.db.query('SELECT content FROM chapters WHERE id=4'))[0].content.includes('gửi đi trước'), 'Delayed save did not arrive');
    await studio.until("!document.querySelector('.studio-editor-footer .primary-btn').disabled", 'Delayed save did not finish');
    assert.match(await studio.eval("document.querySelector('.studio-content').textContent"), /gõ thêm/);
    assert.match(await studio.eval("JSON.parse(localStorage.getItem('mugen_studio_draft_2_4')).content"), /gõ thêm/);
    await studio.eval('window.fetch = window.originalStudioFetch;true');
    await ctrlS();
    await until(async () => (await fixture.db.query('SELECT content FROM chapters WHERE id=4'))[0].content.includes('gõ thêm'), 'Newer typing did not save');
    await studio.until("!document.querySelector('.studio-unsaved')", 'Newer typing stayed dirty');

    await typeContent('<p>Bản có thể mở khi mất mạng.</p>');
    await studio.block('/api/chapters/4');
    await openChapter('Một lá thư'); await openChapter('Chương nháp Studio');
    assert.match(await studio.eval("document.querySelector('.studio-content').textContent"), /mất mạng/);
    await studio.unblock();
    await studio.click('Tải lại để đối chiếu');
    await studio.until("!document.querySelector('.studio-error')", 'Chapter did not reconnect'); await editable();
    await ctrlS();
    await until(async () => (await fixture.db.query('SELECT content FROM chapters WHERE id=4'))[0].content.includes('mất mạng'), 'Offline draft did not save after reconnecting');
    await studio.until("!document.querySelector('.studio-unsaved')", 'Offline draft stayed dirty');
    console.log('PASS: typing during a save stays in the editor and local backup; a chapter can reopen offline from its backup');

    await studio.click('Hẹn giờ đăng'); await studio.wait('input[type=datetime-local]');
    await studio.set('input[type=datetime-local]', '2020-01-01T12:00');
    await studio.click('Gửi duyệt kèm lịch đăng');
    assert.match(await studio.eval("document.querySelector('.dialog').textContent"), /tương lai/);
    const future = new Date(Date.now() + 86400000); const datetime = new Date(future.getTime() - future.getTimezoneOffset()*60000).toISOString().slice(0,16);
    await studio.set('input[type=datetime-local]', datetime); await studio.click('Gửi duyệt kèm lịch đăng');
    await studio.until("!document.querySelector('.dialog')", 'Schedule dialog did not close');
    const pendingChapter = (await fixture.db.query('SELECT status,scheduled_release FROM chapters WHERE id=4'))[0];
    assert.equal(pendingChapter.status, 'pending'); assert.ok(pendingChapter.scheduled_release);
    await openChapter('Chương có lịch Studio'); await typeContent('<p>Chỉnh sửa trên máy, lịch vẫn còn.</p>');
    const scheduledBefore = (await fixture.db.query('SELECT scheduled_release FROM chapters WHERE id=5'))[0].scheduled_release;
    await sleep(31000);
    const scheduledAfter = (await fixture.db.query('SELECT status,scheduled_release,content FROM chapters WHERE id=5'))[0];
    assert.equal(scheduledAfter.status, 'scheduled'); assert.equal(+scheduledAfter.scheduled_release, +scheduledBefore);
    assert.doesNotMatch(scheduledAfter.content, /lịch vẫn còn/);
    await studio.click('Lưu thay đổi');
    await until(async () => (await fixture.db.query('SELECT content FROM chapters WHERE id=5'))[0].content.includes('lịch vẫn còn'), 'Scheduled edit did not save');
    assert.equal((await fixture.db.query('SELECT status FROM chapters WHERE id=5'))[0].status, 'scheduled');
    console.log('PASS: scheduling validates future times, requires approval, and a full autosave interval preserves approved schedules');

    await studio.click('Đổi tên Tập 02');
    await studio.wait('.dialog input'); await studio.set('.dialog input', 'Tập 02: Hành trình');
    await studio.click('Lưu thay đổi'); await studio.until("!document.querySelector('.dialog')", 'Volume rename did not finish');
    assert.equal((await fixture.db.query('SELECT volume_name FROM chapters WHERE id=5'))[0].volume_name, 'Tập 02: Hành trình');
    await studio.click('Chọn Chương nháp Studio');
    await studio.click('Chuyển 1 chương'); await studio.wait('.dialog input');
    await studio.set('.dialog input', 'Tập 03'); await studio.click('Lưu thay đổi');
    await until(async () => (await fixture.db.query('SELECT volume_name FROM chapters WHERE id=4'))[0].volume_name === 'Tập 03', 'Bulk move did not persist');
    await studio.until("!document.querySelector('.dialog')", 'Move dialog did not close');
    await studio.click('Đưa Chương có lịch Studio lên');
    await until(async () => (await fixture.db.query('SELECT id FROM chapters WHERE novel_id=1 ORDER BY sort_order,id'))[1]?.id === 5, 'Chapter reorder did not persist');
    await studio.set('input[type=search]', 'Không có chương này'); await studio.wait('.studio-tree-empty');
    await studio.click('Xóa bộ lọc'); await studio.wait('.studio-chapter-select');
    console.log('PASS: volume rename, bulk move, chapter ordering and empty search all use persisted data');

    for (const theme of ['washi', 'sepia', 'charcoal']) {
        await studio.eval(`document.body.className = 'theme-${theme}';true`);
        for (const width of [1440, 390]) {
            await studio.resize(width);
            await sleep(200);
            assert.ok(await studio.eval(`(() => { const panel = document.querySelector('.studio-editor-panel').getBoundingClientRect(); return panel.left >= 0 && panel.right <= ${width}+.5; })()`), `Studio clipped at ${width} in ${theme}`);
            await studio.shot(`studio-${theme}-${width}`);
            if (width === 390) {
                await studio.eval("document.querySelector('.studio-editor-panel').scrollIntoView({block:'start'});true");
                await studio.shot(`studio-${theme}-mobile-editor`);
                await studio.eval("window.scrollTo({top:0,behavior:'instant'});true");
            }
        }
    }
    await studio.resize(1440);
    await studio.click('Tập trung viết');
    assert.equal(await studio.eval("getComputedStyle(document.querySelector('.studio-sidebar')).display"), 'none');
    await studio.click('Thoát tập trung');
    await studio.close();
    console.log('PASS: Studio renders in all three themes at desktop/mobile widths, with focus mode');
});
