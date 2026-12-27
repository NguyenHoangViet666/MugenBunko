import assert from 'node:assert/strict';
import { withBrowser, sleep, until } from './support/browser.mjs';

await withBrowser({ artifacts: 'scalability' }, async ({ fixture, open, requests }) => {
    for (let index = 0; index < 125; index++) {
        const id = 100 + index;
        await fixture.db.query('INSERT INTO novels (id,title,author_id,genre,summary,type,status,\u0060reads\u0060) VALUES (?,?,?,?,?,?,?,?)',
            [id, 'Scale story ' + index, 2, index === 124 ? 'Romance' : 'Fantasy', 'A story in the library.', 'series', 'ongoing', index]);
        const chapters = index === 124 ? 30 : 3;
        for (let chapter = 0; chapter < chapters; chapter++) await fixture.db.query("INSERT INTO chapters (novel_id,volume_name,title,content,status,sort_order) VALUES (?,'Volume',?,'<p>A chapter for reading.</p>','published',?)", [id, 'Chapter ' + (chapter + 1), chapter]);
    }
    for (let index = 0; index < 45; index++) await fixture.db.query("INSERT INTO forum_posts (title,content,author_id,category) VALUES (?, 'Discussion content',2,'general')", ['Scale discussion ' + index]);
    await fixture.db.query("INSERT INTO friends (user_id_1,user_id_2,status) VALUES (2,3,'accepted')");
    const page = await open('/', { guest: true });
    await page.wait('.hero-shelf');
    assert.ok(requests.some(url => url.includes('/novels/home')), 'Home did not use its bounded feed');
    assert.equal(requests.filter(url => /\/api\/novels\?/.test(url)).length, 0, 'Home exhausted the legacy catalog');
    await page.visit('/explore');
    await page.until('document.querySelectorAll(".novel-card").length===12', 'Explore did not render 12 cards');
    const first = await page.eval('[...document.querySelectorAll(".novel-card-title")].map(e=>e.textContent)');
    await page.eval('[...document.querySelectorAll(".pagination button")].find(b=>b.textContent.trim()==="2").click();true');
    await until(async () => {
        const next = await page.eval('[...document.querySelectorAll(".novel-card-title")].map(e=>e.textContent)');
        return next.length === 12 && next.every(title => !first.includes(title));
    }, 'Explore page 2 was not distinct');
    await page.eval('(()=>{const s=[...document.querySelectorAll(".explore-filter-bar select")].find(s=>[...s.options].some(o=>o.value==="Romance"));s.value="Romance";s.dispatchEvent(new Event("change",{bubbles:true}));return true;})()');
    await page.until('document.querySelectorAll(".novel-card").length===1 && document.querySelector(".novel-card-title")?.textContent.includes("Scale story 124")', 'Genre filtering missed a title outside the first legacy page');
    await page.eval('document.querySelector(".novel-card-title a, a.novel-card-title, .novel-card a").click();true');
    await page.wait('.detail-actions');
    assert.ok(requests.some(url => url.includes('/novels/224')), 'Details did not load full metadata');
    assert.equal((await (await fetch(fixture.url + '/api/novels/224')).json()).chapters.length, 30);
    await page.visit('/forum');
    await page.until('document.querySelectorAll(".forum-feed .forum-post-title").length===20', 'Forum did not render a 20-item feed');
    await page.eval('[...document.querySelectorAll(".forum-feed-pagination button")].find(b=>b.textContent.includes("Trang sau")).click();true');
    await page.until('document.querySelector(".forum-feed-pagination")?.textContent.includes("Trang 2") && document.querySelectorAll(".forum-feed .forum-post-title").length===20', 'Forum page 2 failed');
    console.log('PASS: bounded Home, 12-card catalog, global genre filter, full details and 20-post forum pagination');
    await page.resize(390, 844);
    assert.equal(await page.overflows(), false, 'Narrow forum overflow');
    await page.shot('forum-390');
    await page.close();
    const detailForResume = await (await fetch(fixture.url + '/api/novels/224')).json();
    const storedProgress = await fetch(fixture.url + '/api/reader/progress/224', { method: 'PUT', headers: { Authorization: 'Bearer ' + fixture.token(2), 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapterId: detailForResume.chapters[7].id, scrollRatio: .5, paragraphIndex: 0, paragraphOffset: 0, updatedAt: Date.now() }) });
    assert.equal(storedProgress.status, 200);
    const chat = await open('/');
    await chat.wait('.chat-bubble-btn');
    await chat.until('document.querySelector(".header-resume")?.getAttribute("href")==="/novel/224/reader/7"', 'Cross-device middle-chapter resume was not restored');
    await sleep(1500);
    const count = requests.filter(url => url.includes('/messages/unread-count')).length;
    await sleep(11000);
    assert.equal(requests.filter(url => url.includes('/messages/unread-count')).length, count, 'Healthy chat continued polling unread');
    const sent = await fetch(fixture.url + '/api/social/messages/send', { method: 'POST', headers: { Authorization: 'Bearer ' + fixture.token(3), 'Content-Type': 'application/json' }, body: JSON.stringify({ receiverId: 2, messageText: 'Pushed without polling' }) });
    assert.equal(sent.status, 200);
    await chat.until('document.querySelector(".chat-badge")?.textContent==="1"', 'Incoming message was not pushed');
    await chat.eval('document.querySelector(".chat-bubble-btn").click();true');
    await chat.wait('.chat-friend-item');
    await chat.eval('document.querySelector(".chat-friend-item").click();true');
    await chat.until('document.querySelector(".chat-messages-container")?.textContent.includes("Pushed without polling")', 'Conversation history missing');
    await chat.until('!document.querySelector(".chat-badge")', 'Unread state was not reconciled');
    await chat.set('.chat-textarea', 'Keep my draft');
    await chat.block('*/api/social/messages/send');
    await chat.eval('document.querySelector(".chat-send-btn").click();true');
    await chat.wait('.chat-box [role="alert"]');
    assert.equal(await chat.eval('document.querySelector(".chat-textarea").value'), 'Keep my draft');
    await chat.unblock();
    console.log('PASS: no 5-second unread polling, instant delivery, read reconciliation and preserved failed draft');

    await chat.visit('/profile/upgrade_reader');
    await chat.wait('.profile-tab-btn');
    await chat.eval('[...document.querySelectorAll(".profile-tab-btn")].find(b=>b.textContent.includes("Bài viết diễn đàn")).click();true');
    await chat.until('document.querySelectorAll(".public-profile-post-card").length===20', 'Profile posts were limited to the Home sample');
    const beforeProfile = requests.filter(url => url.includes('/forum/posts?author=')).length;
    await sleep(1200);
    assert.equal(requests.filter(url => url.includes('/forum/posts?author=')).length, beforeProfile, 'Profile request rendered a fetch loop');
    await chat.eval('[...document.querySelectorAll("nav[aria-label=\\"Trang bài viết cá nhân\\"] button")].find(b=>b.textContent.includes("Trang sau")).click();true');
    await chat.until('document.querySelector("nav[aria-label=\\"Trang bài viết cá nhân\\"]")?.textContent.includes("2 / 3") && document.querySelectorAll(".public-profile-post-card").length===20', 'Profile next page failed');
    const collection = await fetch(fixture.url + '/api/library/collections', { method: 'POST', headers: { Authorization: 'Bearer ' + fixture.token(2), 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Scale collection', description: '', isPublic: false, coverNovelId: null }) });
    assert.equal(collection.status, 201);
    await chat.visit('/library');
    await chat.wait('.collection-select-button');
    await chat.eval('document.querySelector(".collection-select-button").click();true');
    await chat.wait('.collection-add-form');
    await chat.set('input[aria-label="Tìm truyện để thêm"]', 'Scale story 124');
    await chat.until('document.querySelector("select[aria-label=\\"Truyện cần thêm\\"] option[value=\\"224\\"]") && !document.querySelector("select[aria-label=\\"Truyện cần thêm\\"]").disabled', 'Collection search did not reach the global catalog');
    await chat.set('select[aria-label="Truyện cần thêm"]', '224');
    await chat.eval('document.querySelector(".collection-add-form button").click();true');
    await chat.until('document.querySelector(".selected-collection-panel .shelf-card-grid")?.textContent.includes("Scale story 124")', 'New collection member did not render');
    console.log('PASS: paginated profile without fetch loops and global collection search/add');

    await chat.close();
});
