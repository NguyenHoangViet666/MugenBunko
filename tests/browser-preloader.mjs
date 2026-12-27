import assert from 'node:assert/strict';
import { withBrowser, sleep } from './support/browser.mjs';

await withBrowser({ artifacts: 'preloader' }, async ({ open }) => {
    const waitRevealed = async page => {
        await page.until('!document.querySelector("#startup-preloader")', 'Opening did not finish', 10000);
        assert.equal(await page.eval('document.querySelector("#root").inert'), false);
        assert.equal(await page.eval('document.querySelector("#root").hasAttribute("aria-hidden")'), false);
    };
    for (const options of [
        { theme: 'washi', width: 1440, height: 1000 },
        { theme: 'sepia', width: 320, height: 740 },
        { theme: 'charcoal', width: 390, height: 844, reduced: true },
        { theme: 'washi', width: 740, height: 390 },
        { theme: 'washi', width: 320, height: 568 },
    ]) {
        const page = await open('/', { guest: true, width: options.width, height: options.height, reducedMotion: options.reduced, storage: { mugen_theme: options.theme }, before: page => page.hold('*/api/novels*') });
        await page.until("Boolean(document.querySelector('#startup-preloader'))", 'Opening did not show');
        assert.equal(await page.eval('document.querySelector("#root").inert'), true);
        await page.until(`document.body.classList.contains('theme-${options.theme}')`, 'Opening ignored saved theme');
        const clipped = await page.eval(`(() => [...document.querySelectorAll('.startup-preloader__wordmark,.startup-preloader__edition,.startup-preloader__title,.startup-preloader__status,#startup-preloader-skip')]
            .filter(e=>e.getClientRects().length).map(e=>({name:e.className,r:e.getBoundingClientRect()}))
            .filter(e=>e.r.left<0||e.r.right>${options.width}||e.r.top<0||e.r.bottom>${options.height}).map(e=>e.name))()`);
        assert.deepEqual(clipped, [], 'Opening text or skip control is clipped');
        if (options.reduced) {
            assert.equal(await page.eval('document.querySelector("#startup-preloader").getAnimations({subtree:true}).filter(a=>a.playState==="running").length'), 0, 'Reduced motion still animates');
        }
        await page.shot(`${options.theme}-${options.width}`);
        if (options.theme === 'washi' && options.width === 1440) {
            await page.release();
            await waitRevealed(page);
            await page.wait('.home-page');
            for (const route of ['/about', '/explore', '/']) {
                await page.visit(route);
                await page.waitPath(route);
                await sleep(250);
                assert.equal(await page.eval('document.querySelector("#startup-preloader")'), null, 'Opening replayed during navigation');
            }
            await page.hold('*/api/novels*');
            await page.send('Page.reload', { ignoreCache: true });
            await page.until("Boolean(document.querySelector('#startup-preloader-skip'))", 'Opening did not return on a fresh load');
            await page.eval('document.querySelector("#startup-preloader-skip").click();true');
            await waitRevealed(page);
            await page.release();
            console.log('PASS: entrance reveals on readiness, stays absent during navigation and returns on a fresh load');
        } else if (options.theme === 'charcoal') {
            // Keep the real novels request pending: the watchdog must release the page.
            await waitRevealed(page);
            await page.release();
            console.log('PASS: bounded waiting on a stalled API, with reduced motion');
        } else {
            await page.eval('document.querySelector("#startup-preloader-skip").focus();true');
            await page.press('Enter');
            await waitRevealed(page);
            assert.ok(await page.eval('document.querySelector("#root").contains(document.activeElement)'), 'Skip lost keyboard focus');
            await page.release();
        }
        await page.close();
        console.log(`PASS: ${options.theme} opening at ${options.width}x${options.height}`);
    }
    const reader = await open('/novel/1/reader/0', { guest: true, width: 1200, storage: { mugen_readprogress_guest_1: JSON.stringify({ version: 2, novelId: 1, chapterId: 1, chapterIndex: 0, scrollRatio: .4, paragraphIndex: 22, paragraphOffset: .2, completedChapterIds: [], updatedAt: Date.now() }) } });
    await reader.wait('.reader-content-body p');
    await waitRevealed(reader);
    await reader.until('scrollY > 1000', 'Entrance reset the restored reading position');
    await reader.close();
    const rules = await open('/rules?section=3', { guest: true });
    await rules.wait('#rule-3 h2');
    await waitRevealed(rules);
    assert.equal(await rules.eval('document.activeElement===document.querySelector("#rule-3 h2")'), true, 'Rule focus was not restored after the entrance');
    assert.ok(await rules.eval('scrollY > 100'), 'Entrance reset the rule deep link');
    await rules.close();
    console.log('PASS: entrance preserves reader position and rule deep links');
});
