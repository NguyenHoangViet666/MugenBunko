import assert from 'node:assert/strict';
import { withBrowser, sleep, until } from './support/browser.mjs';

await withBrowser({ artifacts: 'upgrades' }, async ({ fixture, open }) => {
    const guestReader = await open('/novel/1', { guest: true });
    await guestReader.wait('.detail-actions');
    // A last-chapter position with no completed chapters must still be resumable.
    await guestReader.eval(`localStorage.setItem('mugen_readprogress_guest_1',JSON.stringify({version:2,novelId:1,chapterId:2,chapterIndex:1,scrollRatio:.4,paragraphIndex:15,paragraphOffset:.2,completedChapterIds:[],updatedAt:Date.now()}));true`);
    await guestReader.reload();
    await guestReader.wait('.detail-actions');
    await guestReader.click('Đọc tiếp chương 2');
    await guestReader.wait('.reader-content-body p');
    assert.equal(await guestReader.eval("document.querySelector('.reader-chapter-heading h1').textContent"), 'Chương 2: Khu vườn sau thư viện');
    assert.equal(await guestReader.path(), '/novel/1/reader/1');
    console.log('PASS: guest resumes the saved last chapter without requiring completed chapters');
    await guestReader.close();

    const reader = await open('/novel/1/reader/0');
    await reader.wait('.reader-content-body p');
    await reader.until('document.documentElement.scrollHeight > 5000', 'Reader did not lay out');
    // Font loading can finish after the article first appears. Wait for the
    // Reader's initial position capture so its restore cannot undo our scroll.
    await reader.until("Boolean(localStorage.getItem('mugen_readprogress_upgrade_reader_1'))", 'Reader did not finish restoring its initial position', 45000);
    await reader.eval(`window.scrollTo({top:window.scrollY + document.querySelectorAll('.reader-content-body p')[22].getBoundingClientRect().top - 90,behavior:'instant'});true`);
    await reader.until("JSON.parse(localStorage.getItem('mugen_readprogress_upgrade_reader_1'))?.paragraphIndex >= 20", 'Reader did not capture the scrolled paragraph');
    await reader.visit('/library');
    await reader.wait('.personal-library');
    const saved = await until(async () => {
        const rows = await fixture.db.query('SELECT paragraph_index, paragraph_offset, scroll_ratio FROM reading_progress WHERE user_id = 2 AND novel_id = 1');
        return rows[0]?.paragraph_index >= 20 ? rows[0] : null;
    }, 'Reading position did not reach MySQL');

    const secondDevice = await open('/novel/1/reader/0', { width: 1200 });
    await secondDevice.wait('.reader-content-body p'); await sleep(1500);
    const resumed = await secondDevice.eval("JSON.parse(localStorage.getItem('mugen_readprogress_upgrade_reader_1'))");
    assert.ok(Math.abs(resumed.paragraphIndex - saved.paragraph_index) <= 1, 'Second device resumed a different paragraph');
    await secondDevice.until('window.scrollY > 1000', 'Second device did not restore scroll', 45000);
    await secondDevice.shot('reader');
    await secondDevice.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    await secondDevice.eval("window.dispatchEvent(new Event('offline'));window.scrollTo({top:window.scrollY + document.querySelectorAll('.reader-content-body p')[35].getBoundingClientRect().top - 90,behavior:'instant'});true");
    await sleep(2200);
    assert.ok(await secondDevice.eval("JSON.parse(localStorage.getItem('mugen_readprogress_upgrade_reader_1')).pending"));
    await secondDevice.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await secondDevice.eval("window.dispatchEvent(new Event('online'));true");
    await until(async () => (await fixture.db.query('SELECT paragraph_index FROM reading_progress WHERE user_id = 2 AND novel_id = 1'))[0]?.paragraph_index >= 33, 'Offline position was not synchronized');
    console.log('PASS: paragraph resume across separate browser contexts and offline recovery');
    await secondDevice.close();

    await reader.click('Tạo kệ sách'); await reader.wait('.dialog input[maxlength="80"]');
    await reader.set('.dialog input[maxlength="80"]', 'Để dành cuối tuần');
    await reader.set('.dialog textarea', 'Những câu chuyện cho một buổi chiều yên tĩnh.');
    await reader.eval("document.querySelector('.dialog input[type=checkbox]').click();true");
    await reader.click('Lưu kệ sách'); await reader.wait('.collection-tile');
    await reader.eval("document.querySelector('.collection-select-button').click();true");
    await reader.wait('.collection-add-form select:not(:disabled) option[value="1"]'); await reader.set('.collection-add-form select', '1');
    await reader.click('Thêm vào kệ'); await reader.wait('.selected-collection-panel .novel-shelf-card');
    await reader.shot('library');
    const collections = await fixture.db.query('SELECT share_id FROM library_collections WHERE user_id = 2');
    const guest = await open('/collection/' + collections[0].share_id, { guest: true });
    await guest.wait('.public-collection .novel-shelf-card');
    await reader.click('Chỉnh sửa'); await reader.wait('.dialog');
    await reader.eval("document.querySelector('.dialog input[type=checkbox]').click();true"); await reader.click('Lưu kệ sách');
    await until(async () => (await fixture.db.query('SELECT is_public FROM library_collections WHERE user_id = 2'))[0]?.is_public === 0, 'Privacy change did not persist');
    await guest.reload(); await guest.wait('.load-error-card');
    console.log('PASS: create shelf, add novel, share publicly and revoke public access');
    await guest.close();

    const headers = { Authorization: 'Bearer ' + fixture.token(2), 'Content-Type': 'application/json' };
    const response = await fetch(fixture.url + '/api/chapters', { method: 'POST', headers, body: JSON.stringify({ id: 2, novelId: 1, volumeName: 'Tập 01', title: 'Bản chỉnh sửa mới', content: '<p>Nội dung đã lưu mới.</p>', status: 'draft' }) });
    assert.equal(response.status, 200);
    await reader.eval('sessionStorage.clear();true'); await reader.visit('/studio');
    await reader.reload(); await reader.wait('.studio-novel-select');
    await reader.eval("document.querySelector('.studio-novel-select').click();true"); await reader.wait('.studio-chapter-select');
    await reader.eval("[...document.querySelectorAll('.studio-chapter-select')].find(e=>e.textContent.includes('Bản chỉnh sửa mới')).click();true");
    await reader.until("document.querySelector('.editor-body-textarea')?.dataset.loadedChapterId==='2'", 'Editor did not load');
    await reader.eval("document.querySelector('.editor-body-textarea').innerHTML='<p>Đoạn đang viết chưa lưu.</p>';document.querySelector('.editor-body-textarea').dispatchEvent(new Event('input',{bubbles:true}));true");
    await reader.click('Lịch sử phiên bản'); await reader.wait('.version-list-item');
    await reader.eval("[...document.querySelectorAll('.version-list-item')].find(e=>e.textContent.includes('Khu vườn sau thư viện')).click();true");
    await reader.wait('.version-preview pre'); await reader.shot('studio-history');
    await reader.click('Khôi phục thành bản nháp'); await reader.confirm();
    await reader.until("!document.querySelector('.version-history') && document.querySelector('.editor-body-textarea')?.textContent.includes('Đoạn 1.')", 'Version restore did not update editor');
    const preserved = await fixture.db.query("SELECT id FROM chapter_versions WHERE chapter_id = 2 AND content LIKE '%Đoạn đang viết chưa lưu%'"); assert.ok(preserved.length);
    console.log('PASS: preview and restore chapter version while preserving unsaved editor content');
    await reader.close();

    await fixture.db.query('INSERT INTO forum_posts (title, content, author_id, category) VALUES (?, ?, 2, ?)', ['Kiểm tra phục hồi diễn đàn', '<p>Một bài thảo luận để kiểm tra kết nối.</p>', 'general']);
    const forum = await open('/explore', { guest: true });
    await forum.wait('.app-header');
    await forum.block('/api/forum/posts*');
    await forum.visit('/forum');
    await forum.wait('.load-error-card');
    assert.equal(await forum.eval("Boolean(document.querySelector('.forum-empty'))"), false, 'Network errors must not appear as an empty feed');
    await forum.shot('forum-network-error');
    await forum.unblock();
    await forum.click('Thử lại');
    await forum.wait('.forum-post');
    assert.equal(await forum.eval("Boolean(document.querySelector('.load-error-card'))"), false);
    for (const theme of ['charcoal', 'sepia', 'washi']) {
        await forum.eval("document.querySelector('.theme-toggle-btn').click();true");
        await forum.until(`document.body.classList.contains('theme-${theme}')`, 'Theme did not change');
        await forum.shot('forum-' + theme);
    }
    console.log('PASS: forum reports network failure and retry restores the feed');
    await forum.close();

    for (const authenticated of [false, true]) {
        const layout = await open('/explore', { guest: !authenticated });
        await layout.wait('.app-header');
        await layout.eval('document.fonts.ready.then(()=>true)');
        for (const width of [320, 390, 768, 992, 1200, 1440]) {
            await layout.resize(width);
            await sleep(150);
            const issues = await layout.eval(`(() => {
                const visible = selector => [...document.querySelectorAll(selector)].map(element => ({ element, rect: element.getBoundingClientRect() })).filter(({ rect }) => rect.width > 0 && rect.height > 0);
                const clipped = visible('.app-header button, .app-header a').filter(({ rect }) => rect.left < -.5 || rect.right > ${width} + .5).map(({ element, rect }) => ({ text: element.getAttribute('aria-label') || element.innerText || element.title, left: rect.left, right: rect.right }));
                const groups = visible('.header-left, .header-search, .header-actions');
                const overlaps = groups.flatMap((a, i) => groups.slice(i + 1).filter(b => Math.min(a.rect.right,b.rect.right)-Math.max(a.rect.left,b.rect.left)>1 && Math.min(a.rect.bottom,b.rect.bottom)-Math.max(a.rect.top,b.rect.top)>1).map(b => [a.element.className,b.element.className]));
                return { clipped, overlaps };
            })()`);
            assert.deepEqual(issues, { clipped: [], overlaps: [] }, `Header at ${width}px, ${authenticated ? 'signed in' : 'guest'}`);
            if (width === 390) await layout.shot(authenticated ? 'header-mobile-account' : 'header-mobile-guest');
        }
        if (authenticated) {
            await layout.eval("document.querySelector('.user-level-badge').focus();true");
            await layout.press('Enter');
            await layout.wait('.profile-page');
            await layout.eval('history.back();true');
            await layout.wait('.explore-layout');
        }
        await layout.close();
    }
    console.log('PASS: guest and account headers fit 320–1440px');

    const about = await open('/about', { guest: true });
    await about.wait('#about-title');
    await about.close();
    console.log('PASS: lazy pages support direct links and keyboard profile navigation with browser Back');

    const signup = await open('/', { guest: true });
    await signup.wait('.app-header');
    await signup.eval("document.querySelector('.header-actions a[href^=\"/register\"]').click();true"); await signup.wait('#register-email');
    await signup.set('#register-username', 'browser_verified_reader');
    await signup.set('#register-displayname', 'Verified reader');
    await signup.set('#register-password', 'SecurePassword123!');
    await signup.set('#register-confirm-password', 'SecurePassword123!');
    await signup.set('#register-email', 'browser-signup@example.test');
    await signup.click('Gửi mã xác thực');
    await signup.until("document.querySelector('#register-otp')?.value.length===6", 'Development OTP did not reach the registration form');
    await signup.eval("document.querySelector('.auth-form').requestSubmit();true");
    await signup.until("JSON.parse(localStorage.getItem('mugen_session') || 'null')?.username==='browser_verified_reader'", 'Verified registration did not sign in');
    const registered = await fixture.db.query('SELECT email, password FROM users WHERE username = ?', ['browser_verified_reader']);
    assert.equal(registered[0].email, 'browser-signup@example.test'); assert.notEqual(registered[0].password, 'SecurePassword123!');
    assert.equal(await signup.eval("localStorage.getItem('mugen_token')"), null);
    assert.equal(await signup.eval("document.cookie.includes('mugen_auth')"), false, 'Session cookie must be HttpOnly');
    const registeredId = await signup.eval("JSON.parse(localStorage.getItem('mugen_session')).id");
    assert.equal(await signup.eval(`fetch('/api/auth/refresh/${registeredId}').then(response=>response.status)`), 200);
    await signup.eval("document.querySelector('.app-header button[title=\"Đăng xuất\"]').click();true");
    await signup.until("localStorage.getItem('mugen_session')===null", 'Logout did not clear the client session');
    assert.equal(await signup.eval(`fetch('/api/auth/refresh/${registeredId}').then(response=>response.status)`), 401);
    console.log('PASS: verified email registration and automatic sign-in');
    console.log('PASS: cookie authentication, no persisted browser token and server logout');
});
