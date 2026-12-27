import assert from 'node:assert/strict';
import { withBrowser, sleep, until } from './support/browser.mjs';
import { invalidatePublicReads } from '../server/dist/utils/readCache.js';

await withBrowser({ artifacts: 'hero' }, async ({ fixture, open }) => {
    await fixture.db.query("UPDATE novels SET cover = '/assets/default_novel_cover.png' WHERE id IN (1, 2)");
    await fixture.db.query("UPDATE chapters SET status = 'published' WHERE id = 3");
    await fixture.db.query(`INSERT INTO novels (id, title, author_id, genre, summary, status, type, \`reads\`, cover) VALUES
        (3, 'Một ngày mùa thu ở thư viện của những câu chuyện chưa kể', 2, 'Fantasy', 'Một lá thư và một cuộc hẹn giữa những trang sách.', 'ongoing', 'series', 20, '/assets/default_novel_cover.png'),
        (4, 'Lời hẹn dưới tán hoa anh đào', 2, 'Fantasy', 'Gặp lại nhau trong những trang sách còn dang dở.', 'ongoing', 'series', 15, '/assets/default_novel_cover.png'),
        (5, 'Chuyến tàu về phía bình minh', 2, 'Fantasy', 'Một hành trình qua miền ký ức.', 'ongoing', 'series', 10, '/assets/default_novel_cover.png')`);
    await fixture.db.query(`INSERT INTO chapters (novel_id, volume_name, title, content, status, word_count) VALUES
        (3, 'Tập 01', 'Mở đầu', '<p>Chương đầu tiên.</p>', 'published', 1000),
        (4, 'Tập 01', 'Mở đầu', '<p>Chương đầu tiên.</p>', 'published', 1000),
        (5, 'Tập 01', 'Mở đầu', '<p>Chương đầu tiên.</p>', 'published', 1000)`);
    const page = await open('/', { guest: true });
    await page.wait('.hero-motion-toggle');
    await page.until('document.querySelectorAll(".hero-book").length===5', 'Missing featured novels');
    const activeTitle = () => page.eval('document.querySelector(".hero-info h2").textContent');
    const animationTime = () => page.eval('document.querySelector(".hero-progress-fill").getAnimations()[0]?.currentTime');
    const waitPaused = () => page.until('document.querySelector(".hero-shelf").classList.contains("is-paused")', 'Motion did not pause');
    const waitRunning = () => page.until('!document.querySelector(".hero-shelf").classList.contains("is-paused")', 'Motion did not resume');
    const moveMouse = position => page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...position });

    const initialTitle = await activeTitle();
    await until(async () => (await activeTitle()) !== initialTitle, 'Automatic advance failed', 15000);
    await moveMouse(await page.eval('(() => { const r=document.querySelector(".hero-shelf").getBoundingClientRect();return {x:r.left+24,y:r.top+24};})()'));
    await waitPaused(); await sleep(100);
    const pausedTime = await animationTime();
    await page.eval('window.__heroProgress=document.querySelector(".hero-progress-fill");true');
    await sleep(650);
    assert.ok(Math.abs((await animationTime()) - pausedTime) < 2, 'Hover did not freeze progress');
    await moveMouse({ x: 10, y: 10 });
    await waitRunning();
    await until(async () => (await animationTime()) > pausedTime + 20, 'Progress did not resume after mouse leave', 5000);
    assert.equal(await page.eval('window.__heroProgress===document.querySelector(".hero-progress-fill")'), true, 'Progress restarted after hover');

    await page.eval('document.querySelector(".hero-motion-toggle").click();true');
    await waitPaused();
    assert.equal(await page.eval('document.querySelector(".hero-motion-toggle").getAttribute("aria-pressed")'), 'true');
    await page.eval('document.querySelector(".hero-motion-toggle").click();true');
    await waitRunning();
    await page.eval('document.querySelector(".hero-actions .primary-btn").focus();true');
    await waitPaused();
    await page.eval('document.activeElement.blur();true'); await waitRunning();
    const beforeOffscreen = await activeTitle();
    await page.scrollTo('document.querySelector(".hero-shelf").getBoundingClientRect().bottom+scrollY+60');
    await waitPaused(); await sleep(300);
    assert.equal(await activeTitle(), beforeOffscreen);
    await page.scrollTo(0); await waitRunning();
    console.log('PASS: automatic advance, hover/focus/manual/offscreen pauses, and continuous progress');

    // Dừng tự chuyển để soi bố cục.
    await page.eval('document.querySelector(".hero-motion-toggle").click();true'); await waitPaused();
    const thirdTitle = await page.eval('document.querySelectorAll(".hero-spine-title")[2].textContent');
    await page.eval('document.querySelectorAll(".hero-spine")[2].click();true');
    await until(async () => (await activeTitle()) === thirdTitle, 'Clicking a spine did not open that book');
    assert.equal(await page.eval('document.querySelectorAll(".hero-book.is-open").length'), 1);
    for (const theme of ['washi', 'sepia', 'charcoal']) {
        await page.theme(theme);
        for (const width of [1440, 992, 768, 390, 320]) {
            await page.resize(width);
            assert.equal(await page.overflows(), false, `${theme} home overflows at ${width}`);
            const edges = await page.eval('(() => {const r=document.querySelector(".hero-shelf").getBoundingClientRect();return {left:r.left,right:r.right,width:document.documentElement.clientWidth};})()');
            assert.ok(edges.left <= 1 && edges.right >= edges.width - 1, `Hero does not span both screen edges at ${width}: ${JSON.stringify(edges)}`);
            assert.deepEqual(await page.clipped('.hero-shelf button, .hero-book.is-open, .hero-info'), [], `${theme} clipped hero controls at ${width}`);
            const small = await page.eval('[...document.querySelectorAll(".hero-controls button")].filter(e=>e.getBoundingClientRect().width<44||e.getBoundingClientRect().height<44).length');
            assert.equal(small, 0, `Hero controls are too small to tap at ${width}`);
            if ([1440, 390].includes(width)) await page.shot(`${theme}-${width}`);
        }
    }
    await page.motion('reduce');
    await page.until('document.querySelector(".hero-motion-toggle")===null', 'Reduced motion preference ignored');
    assert.equal(await page.eval('document.querySelector(".hero-shelf").getAnimations({subtree:true}).filter(a=>a.playState==="running").length'), 0, 'Motion remains active with reduced motion enabled');
    const reducedTitle = await activeTitle();
    await page.eval('document.querySelector("[aria-label=\\"Truyện sau\\"]").click();true');
    await until(async () => (await activeTitle()) !== reducedTitle, 'Manual navigation stopped with reduced motion');
    console.log('PASS: spines open books, three themes at 320–1440px, tap targets and reduced-motion manual navigation');

    const coverHref = await page.eval('document.querySelector(".hero-book.is-open .hero-cover").getAttribute("href")');
    await page.eval('document.querySelector(".hero-book.is-open .hero-cover").focus();true');
    await page.press('Enter');
    await page.waitPath(coverHref);
    await page.close();
    await fixture.db.query("UPDATE chapters SET status = 'draft' WHERE novel_id <> 1");
    // Sửa thẳng trong cơ sở dữ liệu nên phải tự báo server bỏ bản nhớ đệm của trang chủ.
    invalidatePublicReads();
    const single = await open('/', { guest: true, width: 390 });
    await single.wait('.hero-info h2');
    assert.equal(await single.eval('document.querySelectorAll(".hero-controls").length'), 0);
    await single.shot('single-novel-390');
    await single.close();
    console.log('PASS: keyboard cover navigation and the single featured novel');
});
