import assert from 'node:assert/strict';
import { withBrowser, sleep } from './support/browser.mjs';

await withBrowser({ artifacts: 'header' }, async ({ open }) => {
    const checkLayout = async (page, label) => {
        for (const width of [1920, 1440, 1200, 992, 900, 768, 390, 320]) {
            await page.resize(width);
            assert.deepEqual(await page.clipped('.app-header button, .app-header a, .app-header input'), [], `${label} at ${width}px`);
            assert.ok(await page.eval("document.querySelector('.header-search input').getBoundingClientRect().width > 50"), `Search unavailable: ${label} at ${width}`);
            if (width === 1920 || width === 390) {
                await page.scrollTo(0);
                const height = await page.eval("Math.ceil(document.querySelector('.app-header').getBoundingClientRect().height+(document.querySelector('.top-meta-bar')?.getBoundingClientRect().height||0))");
                await page.shot(`${label}-${width}`, { x: 0, y: 0, width, height });
            }
        }
    };
    for (const authenticated of [false, true]) {
        const page = await open('/explore', { guest: !authenticated });
        const account = authenticated ? 'account' : 'guest';
        await page.wait('.app-header'); await page.wait('.explore-layout');
        assert.equal(await page.eval("document.querySelector('.header-nav-desktop')"), null);
        assert.equal(await page.eval("document.querySelector('.header-resume')"), null);
        await checkLayout(page, `${account}-no-history`);
        await page.eval("document.querySelector('.category-burger-btn').focus();true");
        await page.press('k', { ctrl: true });
        assert.equal(await page.eval("document.activeElement===document.querySelector('.header-search input')"), true);
        await page.set('.header-search input', 'anh đào');
        await page.eval("document.querySelector('.header-search form').requestSubmit();true");
        await page.until("location.pathname==='/explore'&&new URLSearchParams(location.search).get('q')==='anh đào'", 'Search was not kept in the address');
        await page.eval("document.querySelector('.header-search-clear').click();true");
        await page.waitPath('/explore');
        assert.equal(await page.eval("document.querySelector('.header-search input').value"), '');

        await page.eval("document.querySelector('.category-burger-btn').focus();document.querySelector('.category-burger-btn').click();true");
        await page.wait('#site-navigation-drawer');
        await page.until("document.querySelector('#site-navigation-drawer').contains(document.activeElement)", 'Menu did not receive focus');
        await page.press('Tab', { shift: true });
        assert.equal(await page.eval("document.querySelector('#site-navigation-drawer').contains(document.activeElement)"), true);
        await page.press('Escape');
        await page.until("!document.querySelector('#site-navigation-drawer')", 'Escape did not close menu');
        assert.equal(await page.eval("document.activeElement===document.querySelector('.category-burger-btn')"), true);
        await page.eval("document.querySelector('.category-burger-btn').click();true"); await page.wait('#site-navigation-drawer');
        await page.eval("document.querySelector('#site-navigation-drawer a[href=\"/library\"]').click();true");
        await page.wait(authenticated ? '.personal-library' : '.auth-login');
        assert.equal(await page.path(), authenticated ? '/library' : '/login?returnTo=%2Flibrary');
        await page.visit('/explore'); await page.wait('.app-header');

        const username = authenticated ? 'upgrade_reader' : 'guest';
        await page.eval(`localStorage.setItem('mugen_readprogress_${username}_1',JSON.stringify({version:2,novelId:1,chapterId:2,chapterIndex:99,scrollRatio:.4,paragraphIndex:12,paragraphOffset:.2,completedChapterIds:[1],updatedAt:Date.now()}));
            window.dispatchEvent(new StorageEvent('storage',{key:'mugen_readprogress_${username}_1'}));true`);
        await page.wait('.header-resume');
        assert.equal(await page.eval("document.querySelector('.header-resume').getAttribute('href')"), '/novel/1/reader/1');
        assert.match(await page.eval("document.querySelector('.header-resume').textContent"), /Những ngày dưới tán anh đào/);
        await page.eval("document.querySelector('.header-resume').click();true"); await page.wait('.reader-content-body p');
        assert.match(await page.eval("document.querySelector('.reader-chapter-heading h1').textContent"), /Khu vườn sau thư viện/);
        await page.visit('/explore'); await page.wait('.header-resume');
        for (const theme of ['washi', 'sepia', 'charcoal']) {
            for (let step = 0; step < 3; step++) {
                if (await page.eval(`document.body.classList.contains('theme-${theme}')`)) break;
                await page.eval("document.querySelector('.theme-toggle-btn').click();true"); await sleep(100);
            }
            await checkLayout(page, `${account}-resume-${theme}`);
        }
        // The global shortcut must not move focus away from a manuscript or another form.
        await page.eval("const field=document.createElement('textarea');field.id='header-shortcut-editor';document.body.append(field);field.focus();true");
        await page.press('k', { ctrl: true });
        assert.equal(await page.eval('document.activeElement.id'), 'header-shortcut-editor');
        await page.eval("document.querySelector('#header-shortcut-editor').remove();true");
        await page.eval("document.querySelector('.category-burger-btn').click();true"); await page.wait('#site-navigation-drawer');
        await page.click('Về MugenBunko'); await page.wait('.about-story');
        await page.close();
        console.log(`PASS: ${account} search, keyboard navigation, library route, correct reading continuation and 320–1920px layouts in all themes`);
    }
});
