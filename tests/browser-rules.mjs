import assert from 'node:assert/strict';
import { withBrowser } from './support/browser.mjs';

await withBrowser({ artifacts: 'rules' }, async ({ fixture, open }) => {
    const api = async (route, method = 'GET', body) => {
        const response = await fetch(fixture.url + '/api' + route, { method, headers: { Authorization: `Bearer ${fixture.token(2)}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
        return { status: response.status, data: await response.json() };
    };
    const checkWidths = async (page, name) => {
        for (const width of [1440, 1024, 768, 390, 320]) {
            await page.resize(width);
            assert.equal(await page.overflows(), false, `${name} horizontal overflow at ${width}`);
            assert.deepEqual(await page.clipped('.rules-page button, .rules-page input, .rules-page textarea, .rules-page a'), [], `${name} clipped controls at ${width}`);
            if ([1440, 390].includes(width)) { await page.scrollTo(0); await page.shot(`${name}-${width}`); }
        }
        await page.resize(1440);
    };
    const guest = await open('/rules', { guest: true });
    await guest.wait('.rule-article');
    assert.equal(await guest.path(), '/rules');
    assert.equal(await guest.eval(`document.querySelector('a[href="/manage-rules"]')`), null);
    const originalRules = (await api('/policies')).data;
    assert.equal(originalRules.length, 25);
    assert.equal(await guest.eval("document.querySelectorAll('.rule-article').length"), originalRules.length);
    assert.equal(await guest.eval("document.querySelectorAll('.rules-toc a').length"), 25);
    assert.ok(await guest.eval("document.querySelectorAll('.rule-clause h3').length >= 75"));
    for (const theme of ['washi', 'sepia', 'charcoal']) {
        await guest.theme(theme);
        await checkWidths(guest, `public-${theme}`);
    }
    await guest.set('#rules-search', 'dung luong va dinh dang');
    await guest.until("document.querySelectorAll('.rule-article').length===1", 'Accent-insensitive search failed');
    await guest.set('#rules-search', 'zzzzzz-nothing');
    await guest.wait('.rules-document .rules-empty');
    await guest.click('Xóa tìm kiếm');
    await guest.wait('.rule-article');
    const sectionId = originalRules[1].id;
    await guest.eval(`document.querySelector('.rules-toc a[href="/rules?section=${sectionId}"]').click();true`);
    await guest.until(`document.activeElement.closest('article')?.id==='rule-${sectionId}'`, 'Section link did not focus the heading');
    await guest.reload();
    await guest.wait(`#rule-${sectionId}`);
    assert.equal(await guest.path(), `/rules?section=${sectionId}`);
    await guest.visit('/');
    await guest.wait('.app-footer a[href="/rules"]');
    await guest.eval("document.querySelector('.app-footer a[href=\"/rules\"]').click();true");
    await guest.wait('.rules-toc');
    assert.equal(await guest.path(), '/rules');
    await guest.block('*/api/policies*');
    await guest.reload();
    await guest.wait('.rules-page .load-error-card');
    assert.equal(await guest.eval('document.querySelector(".rules-empty")'), null);
    await guest.unblock();
    await guest.click('Thử lại');
    await guest.wait('.rule-article');
    console.log('PASS: public routes, footer, deep links, search, load failure/retry and three themes at 320–1440px');

    await fixture.db.query("INSERT INTO user_roles (user_id, role) VALUES (2, 'admin')");
    fixture.user.roles.push('admin');
    const admin = await open('/manage-rules');
    await admin.wait('.rules-list-item');
    await admin.click('Thêm mới');
    const title = 'Điều khoản kiểm thử giao diện';
    const content = 'Đoạn đầu: tôn trọng mọi người.\nMột dòng tiếp theo.\n\nĐoạn hai. <img src=x onerror=alert(1)>';
    await admin.set('#rule-title', title); await admin.set('#rule-content', content); await admin.set('#rule-order', '15');
    await admin.eval('window.__ruleInput=document.querySelector("#rule-content");true');
    await admin.click('Xem trước');
    assert.equal(await admin.eval('document.querySelector(".rules-preview .rule-prose").textContent'), content.replace('\n\n', ''));
    assert.equal(await admin.eval('document.querySelector(".rules-preview img")'), null);
    await admin.shot('admin-preview');
    await admin.click('Soạn thảo');
    assert.equal(await admin.eval('window.__ruleInput===document.querySelector("#rule-content")'), true);
    assert.ok(!(await api('/policies')).data.some(rule => rule.title === title), 'Local draft leaked publicly');
    await admin.eval(`document.querySelector('.rules-heading a[href="/rules"]').click();true`);
    await admin.wait('.rules-toc');
    await admin.eval(`document.querySelector('.rules-heading a[href="/manage-rules"]').click();true`);
    await admin.wait('#rule-content');
    assert.equal(await admin.eval('document.querySelector("#rule-content").value'), content);
    await admin.reload();
    await admin.wait('#rule-content');
    assert.equal(await admin.eval('document.querySelector("#rule-content").value'), content);
    await admin.eval('document.querySelector(".rules-list-item").click();true');
    await admin.until('document.activeElement.closest("[role=dialog]")!==null', 'Confirmation did not receive keyboard focus');
    await admin.press('Tab', { shift: true });
    assert.equal(await admin.eval('document.activeElement.textContent.trim()'), 'Đồng ý');
    await admin.press('Escape');
    await admin.until(`!document.querySelector('[aria-label="Xác nhận thao tác"]')`, 'Escape did not close confirmation');
    await admin.eval('document.querySelector(".rules-list-item").click();true');
    await admin.click('Hủy bỏ');
    assert.equal(await admin.eval('document.querySelector("#rule-title").value'), title);
    await admin.block('*/api/admin/rules*');
    await admin.click('Công bố điều khoản');
    await admin.wait('.rules-form-error');
    assert.equal(await admin.eval('document.querySelector("#rule-content").value'), content);
    await admin.unblock();
    await admin.eval('document.querySelector(".rules-editor form").requestSubmit();document.querySelector(".rules-editor form").requestSubmit();true');
    await admin.until('document.querySelector(".rules-draft-status")?.textContent==="Đã công bố"', 'Publishing failed');
    let published = (await api('/policies')).data.filter(rule => rule.title === title);
    assert.equal(published.length, 1, 'Duplicate publication');
    assert.equal(published[0].content, content);
    assert.equal(await admin.eval('localStorage.getItem("mugen_rule_draft:2")'), null);
    for (const theme of ['washi', 'charcoal']) {
        await admin.theme(theme);
        await checkWidths(admin, `admin-${theme}`);
    }
    console.log('PASS: private draft/preview, input preservation, reload/navigation recovery, failed publication/retry and duplicate-submit guard');

    const base = published[0];
    await admin.set('#rule-content', 'Bản đang soạn trên trình duyệt');
    const remote = await api(`/admin/rules/${base.id}`, 'PUT', { title: base.title, content: 'Bản mới từ quản trị viên khác', orderIndex: base.order_index, baseRule: base });
    assert.equal(remote.status, 200);
    await admin.click('Công bố thay đổi');
    await admin.wait('.rules-form-error button');
    assert.equal(await admin.eval('document.querySelector("#rule-content").value'), 'Bản đang soạn trên trình duyệt');
    await admin.click('Nạp bản mới từ máy chủ');
    await admin.click('Đồng ý');
    await admin.until(`document.querySelector('#rule-content')?.value==='Bản mới từ quản trị viên khác'`, 'Conflict recovery failed');
    await admin.click('Xóa điều khoản'); await admin.click('Hủy bỏ');
    assert.ok((await api('/policies')).data.some(rule => rule.id === base.id));
    await admin.click('Xóa điều khoản'); await admin.click('Đồng ý');
    await admin.until('document.querySelector("#rule-content")===null', 'Delete did not close the editor');
    assert.ok(!(await api('/policies')).data.some(rule => rule.id === base.id));
    await fixture.db.query('DELETE FROM `rules`');
    await guest.reload();
    await guest.wait('.rules-empty');
    assert.match(await guest.eval('document.querySelector(".rules-empty").textContent'), /Chưa có quy định được công bố/);
    console.log('PASS: concurrent-edit conflict, explicit replacement, delete confirmation and genuine empty state');
    await guest.close(); await admin.close();
});
