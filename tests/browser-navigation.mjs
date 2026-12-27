import assert from 'node:assert/strict';
import { withBrowser, sleep } from './support/browser.mjs';

await withBrowser({ artifacts: 'navigation' }, async ({ fixture, open }) => {
    await fixture.db.query("UPDATE chapters SET status = 'published' WHERE id = 3");
    for (const width of [1440, 390]) {
        const page = await open('/', { guest: true, width });
        await page.wait('.home-page .hero-shelf');
        await page.eval('document.fonts.ready.then(() => true)');
        assert.equal(await page.eval('history.scrollRestoration'), 'manual');
        const scrollDown = async () => {
            await page.eval('window.scrollTo({top:700,behavior:"instant"});true');
            await page.until('scrollY > 100', 'Page did not scroll before navigation');
        };
        const expectTop = async label => {
            await page.until('scrollY === 0', `${label} did not reset scroll`);
            await sleep(300);
            assert.equal(await page.eval('scrollY'), 0, `${label} restored the previous scroll later`);
        };
        const navigate = async (route, selector) => {
            await page.visit(route);
            await page.waitPath(route);
            await page.wait(selector);
        };

        await scrollDown();
        const beforeTheme = await page.eval('scrollY');
        await page.eval('document.querySelector(".theme-toggle-btn").click();true');
        await sleep(400);
        assert.equal(await page.eval('scrollY'), beforeTheme, 'A theme change reset the current page');
        await page.eval('document.querySelector(".app-footer a[href=\\"/about\\"]").click();true');
        await page.wait('.about-story');
        await expectTop('Footer link to the About page');

        await scrollDown();
        await page.eval('document.querySelector(".app-footer a[href=\\"/rules\\"]").click();true');
        await page.wait('#rule-25');
        await expectTop('Footer link to the rules page');

        await scrollDown();
        await navigate('/novel/1', '.detail-actions');
        await expectTop('Novel detail');
        await scrollDown();
        await navigate('/novel/2', '.detail-actions');
        await expectTop('Another novel in the same view');
        await scrollDown();
        await page.eval('history.back();true');
        await page.waitPath('/novel/1');
        await expectTop('Browser Back');
        await scrollDown();
        await page.eval('history.forward();true');
        await page.waitPath('/novel/2');
        await expectTop('Browser Forward');
        console.log(`PASS: ${width}px footer links, same-view novels, Back/Forward and theme changes`);

        await page.eval(`localStorage.setItem('mugen_readprogress_guest_1',JSON.stringify({version:2,novelId:1,chapterId:1,chapterIndex:0,scrollRatio:.4,paragraphIndex:22,paragraphOffset:.2,completedChapterIds:[],updatedAt:Date.now()}));true`);
        await navigate('/novel/1/reader/0', '.reader-content-body p');
        await page.until('scrollY > 1000', 'Saved reader position was not restored');
        await sleep(400);
        assert.ok(await page.eval('scrollY > 1000'), 'Navigation reset the restored reader position');
        await page.eval('document.querySelector(".reader-back-link").click();true');
        await page.wait('.detail-actions');
        await expectTop('Leaving the reader');
        const saved = await page.eval('JSON.parse(localStorage.getItem("mugen_readprogress_guest_1"))');
        assert.ok(saved.paragraphIndex >= 20, 'Leaving the reader overwrote the reading position');

        await navigate('/rules?section=3', '#rule-3 h2');
        await page.until('document.activeElement===document.querySelector("#rule-3 h2") && scrollY > 100', 'Rule deep link lost its scroll target');
        await sleep(300);
        assert.ok(await page.eval('scrollY > 100'), 'Navigation reset a rule deep link');
        await navigate('/rules?section=5', '#rule-5 h2');
        await page.until('document.activeElement===document.querySelector("#rule-5 h2")', 'Same-page rule navigation failed');
        console.log(`PASS: ${width}px reading progress survives navigation and rule links reach their targets`);
        await page.close();
    }
});
