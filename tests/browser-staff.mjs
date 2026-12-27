import assert from 'node:assert/strict';
import { seedFixtureUser } from '../server/dist/tests/fixture.js';
import { withBrowser, sleep, until } from './support/browser.mjs';

await withBrowser({ artifacts: 'staff' }, async ({ fixture, open }) => {
    // Shared staff scenarios use only the isolated fixture database.
    for (let i = 0; i < 12; i++) {
        await seedFixtureUser(fixture.db, "INSERT INTO users (username, password, displayname, status, coins) VALUES (?, 'test-only', ?, 'active', 0)", [`admin_smoke_${i}`, `Thành viên thử nghiệm ${i + 1}`]);
    }
    await fixture.db.query("INSERT INTO user_roles (user_id, role) SELECT id, 'reader' FROM users WHERE username LIKE 'admin_smoke_%'");

    await fixture.db.query("INSERT INTO user_roles (user_id, role) VALUES (2, 'moderator')");
    fixture.user.roles.push('moderator');
    const pendingIds = [];
    for (let i = 0; i < 13; i++) {
        const inserted = await fixture.db.query("INSERT INTO chapters (novel_id, volume_name, title, content, status, word_count) VALUES (1, 'Tập kiểm duyệt', ?, '<p>Nội dung dành cho kiểm duyệt.</p>', 'pending', 7)", [`Chương kiểm duyệt ${i + 1}`]);
        pendingIds.push(inserted.insertId);
    }
    const publishedItem = await fixture.db.query("INSERT INTO chapters (novel_id, volume_name, title, content, status) VALUES (1, 'Tập kiểm duyệt', 'Chương kiểm tra ẩn', '<p>Nội dung đã được xuất bản.</p>', 'published')");
    const reportIds = [];
    const commentIds = [];
    for (let i = 0; i < 12; i++) {
        const comment = await fixture.db.query("INSERT INTO comments (novel_id, user_id, text) VALUES (1, 3, ?)", [`Bình luận kiểm duyệt ${i + 1}`]);
        const report = await fixture.db.query("INSERT INTO reports (reporter_id, comment_id, reason) VALUES (2, ?, ?)", [comment.insertId, `Lý do cần xem xét ${i + 1}`]);
        commentIds.push(comment.insertId); reportIds.push(report.insertId);
    }
    const mod = await open('/mod-dashboard');
    await mod.wait('.mod-workspace');
    await mod.until("!document.querySelector('.admin-refresh').disabled", 'Mod data did not finish loading');
    assert.equal(await mod.eval("document.querySelectorAll('.mod-workspace [role=tab]').length"), 6);
    assert.equal(await mod.eval("document.querySelector('.mod-workspace a[href=\"/admin-dashboard\"]')"), null, 'Pure moderators must not have admin navigation');
    const modTab = async tab => {
        await mod.eval("(() => {const toggle=document.querySelector('.admin-menu-toggle');if(toggle.getClientRects().length && toggle.getAttribute('aria-expanded')==='false')toggle.click();return true})()");
        await mod.eval(`document.querySelector('#mod-tab-${tab}').click();true`);
        await mod.until(`document.querySelector('#mod-panel-${tab}').hidden===false`, `Mod tab ${tab} did not open`);
    };
    await mod.shot('mod-overview');
    await mod.eval("document.querySelector('#mod-tab-overview').focus();true");
    await mod.press('ArrowDown');
    assert.equal(await mod.eval('document.activeElement.id'), 'mod-tab-pending');
    await mod.eval("document.querySelector('[aria-label=\"Trang sau chờ duyệt\"]').click();true");
    assert.ok(await mod.eval("document.querySelector('#mod-panel-pending .admin-pagination').textContent.includes('Trang 2 / 2')"));
    await mod.set('#mod-panel-pending input[type=search]', 'Chương kiểm duyệt 1');
    await mod.block('/api/chapters/' + pendingIds[0]);
    await mod.eval("document.querySelector('[aria-label=\"Xem chương Chương kiểm duyệt 1\"]').click();true");
    await mod.wait('.mod-preview .admin-notice');
    assert.equal(await mod.eval("document.querySelector('.mod-chapter-body')"), null);
    await mod.unblock();
    await mod.click('Thử lại');
    await mod.wait('.mod-chapter-body');
    assert.ok(await mod.eval("document.querySelector('.mod-chapter-body').textContent.includes('Nội dung dành cho kiểm duyệt.')"));
    await mod.shot('mod-preview');
    await mod.click('Duyệt xuất bản');
    await until(async () => (await fixture.db.query('SELECT status FROM chapters WHERE id = ?', [pendingIds[0]]))[0]?.status === 'published', 'Mod approval did not persist');
    await mod.until("!document.querySelector('.mod-preview') && !document.querySelector('.admin-refresh').disabled", 'Approval did not return to the queue');
    await mod.set('#mod-panel-pending input[type=search]', 'Chương kiểm duyệt 2');
    await mod.eval("document.querySelector('[aria-label=\"Trả về nháp Chương kiểm duyệt 2\"]').click();true"); await mod.confirm(false);
    assert.equal((await fixture.db.query('SELECT status FROM chapters WHERE id = ?', [pendingIds[1]]))[0].status, 'pending');
    await mod.eval("document.querySelector('[aria-label=\"Trả về nháp Chương kiểm duyệt 2\"]').click();true"); await mod.confirm();
    await until(async () => (await fixture.db.query('SELECT status FROM chapters WHERE id = ?', [pendingIds[1]]))[0]?.status === 'draft', 'Mod rejection did not persist');
    await mod.until("!document.querySelector('.admin-refresh').disabled", 'Rejection did not refresh');

    await modTab('reports');
    await mod.set('#mod-panel-reports input[type=search]', 'Bình luận kiểm duyệt 11');
    await mod.eval(`document.querySelector('[aria-label="Giữ bình luận báo cáo ${reportIds[10]}"]').click();true`);
    await until(async () => (await fixture.db.query('SELECT id FROM reports WHERE id = ?', [reportIds[10]])).length === 0, 'Filtered report keep action targeted the wrong report');
    assert.equal((await fixture.db.query('SELECT id FROM comments WHERE id = ?', [commentIds[10]])).length, 1, 'Keeping a comment must preserve it');
    await mod.until("!document.querySelector('.admin-refresh').disabled", 'Report keep did not refresh');
    await mod.set('#mod-panel-reports input[type=search]', 'Bình luận kiểm duyệt 12');
    await mod.eval(`document.querySelector('[aria-label="Xóa bình luận báo cáo ${reportIds[11]}"]').click();true`); await mod.confirm();
    await until(async () => (await fixture.db.query('SELECT id FROM comments WHERE id = ?', [commentIds[11]])).length === 0, 'Filtered report delete targeted the wrong comment');
    await mod.until("!document.querySelector('.admin-refresh').disabled", 'Report delete did not refresh');
    await mod.set('#mod-panel-reports input[type=search]', '');
    await mod.shot('mod-reports');
    await modTab('users');
    assert.equal(await mod.eval("document.querySelector('#mod-panel-users [aria-label^=\"Khóa @\"]')"), null, 'Pure moderators must not receive account suspension controls');
    await mod.set('#mod-panel-users input[type=search]', 'upgrade_other');
    assert.equal(await mod.eval("document.querySelectorAll('.mod-users-table tbody tr').length"), 1);
    await mod.set('[aria-label="Lọc trạng thái tài khoản kiểm duyệt"]', 'suspended');
    await mod.wait('#mod-panel-users .admin-empty');
    await mod.click('Xóa bộ lọc');

    await modTab('published');
    await mod.set('#mod-panel-published input[type=search]', 'Chương kiểm tra ẩn');
    await mod.eval("document.querySelector('[aria-label=\"Xem chương Chương kiểm tra ẩn\"]').click();true");
    await mod.wait('.mod-chapter-body');
    await mod.click('Ẩn chương'); await mod.confirm(false);
    assert.equal((await fixture.db.query('SELECT status FROM chapters WHERE id = ?', [publishedItem.insertId]))[0].status, 'published');
    await mod.click('Ẩn chương'); await mod.confirm();
    await until(async () => (await fixture.db.query('SELECT status FROM chapters WHERE id = ?', [publishedItem.insertId]))[0]?.status === 'draft', 'Published chapter did not return to draft');
    await mod.until("!document.querySelector('.mod-preview') && !document.querySelector('.admin-refresh').disabled", 'Hide did not return to the list');
    await mod.until("document.activeElement.id==='mod-tab-published'", 'Closing the last filtered preview did not restore keyboard focus');
    await mod.set('#mod-panel-published input[type=search]', '');

    await mod.block('/api/mod/dashboard');
    await mod.eval("document.querySelector('.admin-refresh').click();true");
    await mod.wait('.admin-notice');
    await mod.unblock();
    await mod.until("!document.querySelector('.admin-notice button').disabled", 'Mod retry stayed disabled');
    await mod.eval("document.querySelector('.admin-notice button').click();true");
    await mod.until("!document.querySelector('.admin-notice') && !document.querySelector('.admin-refresh').disabled", 'Mod retry failed');
    await mod.set('#mod-panel-pending input[type=search]', '');
    for (const theme of ['washi', 'sepia', 'charcoal']) {
        await mod.eval(`document.body.className='theme-${theme}';true`);
        for (const width of [1440, 992, 768, 390, 320]) {
            await mod.resize(width);
            for (const tab of ['pending', 'reports', 'users', 'published']) {
                await modTab(tab);
                const clipped = await mod.eval(`(() => {
                    const root=document.querySelector('.mod-workspace').getBoundingClientRect();
                    const controls=[...document.querySelectorAll('.mod-workspace button,.mod-workspace input,.mod-workspace select')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).filter(e=>{const r=e.getBoundingClientRect();return r.left<-.5||r.right>${width}+.5}).map(e=>e.getAttribute('aria-label')||e.textContent.trim());
                    return {rootClipped:root.left<-.5||root.right>${width}+.5,controls};
                })()`);
                assert.deepEqual(clipped, { rootClipped: false, controls: [] }, `Mod ${tab}, ${theme}, ${width}px`);
                if ((width === 1440 || width === 390) && tab === 'pending') await mod.shot(`mod-pending-${theme}-${width}`);
            }
        }
    }
    await mod.close();
    await fixture.db.query("DELETE FROM user_roles WHERE user_id = 2 AND role = 'moderator'");
    fixture.user.roles.splice(fixture.user.roles.indexOf('moderator'), 1);
    console.log('PASS: moderator sidebar, preview/retry, chapter approval/rejection/hiding, filtered report actions, role-aware controls and responsive themes.');

    // Administration is exercised with a real staff account in the isolated fixture.
    await fixture.db.query("INSERT INTO user_roles (user_id, role) VALUES (2, 'admin')");
    fixture.user.roles.push('admin');
    await fixture.db.query("UPDATE users SET author_request = 'pending', displayname = 'Độc giả khác với tên hiển thị rất dài để kiểm tra bố cục' WHERE id = 3");
    const admin = await open('/admin-dashboard');
    await admin.wait('.admin-workspace');
    await admin.until("document.querySelector('.admin-refresh') && !document.querySelector('.admin-refresh').disabled", 'Admin data did not finish loading');
    assert.equal(await admin.eval("document.querySelectorAll('.admin-nav-item').length"), 7);
    assert.equal(await admin.eval("getComputedStyle(document.querySelector('.admin-workspace')).display"), 'grid');
    const adminTab = async tab => {
        await admin.eval(`document.querySelector('#admin-tab-${tab}').click();true`);
        await admin.until(`document.querySelector('#admin-panel-${tab}').hidden === false`, `Admin tab ${tab} did not open`);
    };
    await admin.shot('admin-overview');
    await admin.eval("document.querySelector('#admin-tab-overview').focus();true");
    await admin.press('ArrowDown');
    assert.equal(await admin.eval('document.activeElement.id'), 'admin-tab-users');
    assert.equal(await admin.eval("document.querySelector('#admin-tab-users').getAttribute('aria-selected')"), 'true');
    await admin.eval("document.querySelector('[aria-label=\"Trang sau tài khoản\"]').click();true");
    assert.ok(await admin.eval("document.querySelector('#admin-panel-users .admin-pagination').textContent.includes('Trang 2 / 2')"));
    await admin.set('#admin-panel-users input[type=search]', 'upgrade_other');
    assert.equal(await admin.eval("document.querySelectorAll('.admin-users-table tbody tr').length"), 1);
    await admin.set('#admin-panel-users input[type=search]', 'no-such-account');
    await admin.wait('#admin-panel-users .admin-empty');
    await admin.click('Xóa bộ lọc');
    await admin.set('[aria-label="Lọc tài khoản"]', 'pending');
    await admin.shot('admin-users');
    await admin.eval("document.querySelector('.admin-request-actions .text-action').click();true");
    await until(async () => (await fixture.db.query('SELECT author_request FROM users WHERE id = 3'))[0]?.author_request === 'approved', 'Author approval did not persist');
    await admin.until("!document.querySelector('.admin-refresh').disabled", 'Author approval did not refresh');

    await adminTab('events');
    await admin.set('#admin-event-title', 'Sự kiện quản trị thử nghiệm');
    await admin.set('#admin-event-description', 'Một thông báo được lưu từ giao diện mới.');
    await admin.set('#admin-event-content', '<p>Nội dung vẫn còn khi đổi tab.</p>');
    await adminTab('novels');
    await admin.set('#admin-panel-novels input[type=search]', 'khong-co-tac-pham');
    await admin.wait('#admin-panel-novels .admin-empty');
    await admin.click('Xóa bộ lọc');
    await admin.wait('.admin-novels-table tbody tr');
    await admin.shot('admin-novels');
    await adminTab('events');
    assert.equal(await admin.eval("document.querySelector('#admin-event-title').value"), 'Sự kiện quản trị thử nghiệm');
    await admin.block('/api/events');
    await admin.click('Lưu bản nháp');
    await admin.until("document.querySelector('.toast-message').textContent.includes('Không thể kết nối')", 'Failed event save did not report an error');
    assert.equal(await admin.eval("document.querySelector('#admin-event-content').value"), '<p>Nội dung vẫn còn khi đổi tab.</p>');
    await admin.unblock();
    await admin.click('Lưu bản nháp');
    const savedEvent = await until(async () => (await fixture.db.query("SELECT id FROM events WHERE title = 'Sự kiện quản trị thử nghiệm'"))[0], 'Event draft was not saved');
    await admin.until("document.querySelector('.admin-event-list').textContent.includes('Sự kiện quản trị thử nghiệm')", 'Saved event did not reach the list');
    await admin.click('Phát hành Sự kiện quản trị thử nghiệm');
    await until(async () => (await fixture.db.query('SELECT status FROM events WHERE id = ?', [savedEvent.id]))[0]?.status === 'active', 'Event did not publish');
    await admin.wait('.admin-live-event');
    await admin.shot('admin-events');
    await admin.click('Dừng hiển thị');
    await until(async () => (await fixture.db.query('SELECT status FROM events WHERE id = ?', [savedEvent.id]))[0]?.status === 'draft', 'Event did not stop');
    await admin.until("!document.querySelector('.admin-refresh').disabled", 'Event stop did not finish');

    await adminTab('genres');
    await admin.set('#admin-new-genre', 'Thể loại thử nghiệm');
    await admin.click('Thêm thể loại');
    await until(async () => (await fixture.db.query("SELECT name FROM genres WHERE name = 'Thể loại thử nghiệm'")).length === 1, 'Genre was not saved');
    await adminTab('homepage');
    await admin.until("document.querySelector('#admin-featured-novel')?.disabled===false", 'Featured novel list did not load');
    await admin.set('#admin-featured-novel', '1');
    await until(async () => (await fixture.db.query("SELECT value FROM site_settings WHERE name = 'featured_novel'"))[0]?.value === '1', 'Featured novel was not saved on the server');
    await admin.wait('.admin-featured-preview');

    await admin.block('/api/mod/dashboard');
    await admin.eval("document.querySelector('.admin-refresh').click();true");
    await admin.wait('.admin-notice');
    assert.equal(await admin.eval("document.querySelector('[aria-label=\"Lọc tài khoản\"]').value"), 'pending', 'Existing filter should be retained after a network error');
    assert.equal(await admin.eval("document.querySelector('#admin-panel-users .admin-empty') !== null"), false, 'A network error must not be presented as an empty list');
    await admin.unblock();
    await admin.until("!document.querySelector('.admin-notice button').disabled", 'Admin retry stayed disabled');
    await admin.eval("document.querySelector('.admin-notice button').click();true");
    await admin.until("!document.querySelector('.admin-notice') && !document.querySelector('.admin-refresh').disabled", 'Admin retry failed');

    for (const theme of ['washi', 'sepia', 'charcoal']) {
        await admin.eval(`document.body.className='theme-${theme}';true`);
        for (const width of [1440, 992, 768, 390, 320]) {
            await admin.resize(width);
            await sleep(150);
            if (width <= 760) {
                await admin.eval("document.querySelector('.admin-menu-toggle').click();true");
                await admin.until("document.querySelector('.admin-menu-toggle').getAttribute('aria-expanded')==='true'", 'Mobile admin menu did not expand');
            }
            await adminTab('users');
            await admin.set('[aria-label="Lọc tài khoản"]', 'all');
            const clipped = await admin.eval(`(() => {
                const root=document.querySelector('.admin-workspace').getBoundingClientRect();
                const controls=[...document.querySelectorAll('.admin-workspace button,.admin-workspace input,.admin-workspace select')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).filter(e=>{const r=e.getBoundingClientRect();return r.left<-.5||r.right>${width}+.5}).map(e=>e.getAttribute('aria-label')||e.textContent.trim());
                return {rootClipped:root.left<-.5||root.right>${width}+.5,controls};
            })()`);
            assert.deepEqual(clipped, { rootClipped: false, controls: [] }, `Admin ${theme}, ${width}px`);
            if (width === 1440 || width === 390) await admin.shot(`admin-users-${theme}-${width}`);
        }
    }
    await admin.resize(1440);
    await adminTab('events');
    await admin.click('Xem trước Sự kiện quản trị thử nghiệm');
    await admin.wait('.event-content');
    assert.equal(await admin.path(), '/event/' + savedEvent.id);
    await admin.reload();
    await admin.wait('.event-content');
    assert.ok(await admin.eval("document.querySelector('.event-content').textContent.includes('Nội dung vẫn còn khi đổi tab.')"));
    await admin.eval('history.back();true');
    await admin.wait('.admin-workspace');
    await admin.eval("document.querySelector('.admin-sidebar-links a[href=\"/manage-rules\"]').click();true");
    await admin.wait('.rules-admin');
    assert.equal(await admin.path(), '/manage-rules');
    await admin.reload();
    await admin.wait('.rules-admin');
    await admin.eval('history.back();true');
    await admin.wait('.admin-workspace');
    await admin.close();
    console.log('PASS: admin sidebar, keyboard tabs, filters, pagination, author approval, event lifecycle, drafts, retry and responsive themes.');
});
