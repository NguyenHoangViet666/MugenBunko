import assert from 'node:assert/strict';
import { withBrowser, sleep } from './support/browser.mjs';

const countFrames = `window.__aboutRafCalls=0;const originalRaf=window.requestAnimationFrame;window.requestAnimationFrame=function(callback){window.__aboutRafCalls++;return originalRaf.call(window,callback)};`;

await withBrowser({ artifacts: 'about' }, async ({ open }) => {
    const page = await open('/about', { guest: true, script: countFrames });
    await page.wait('.about-story--motion-ready');
    await page.until('document.querySelector(".about-story__closing").classList.contains("about-reveal-pending")', 'Below-fold content did not prepare for reveal');
    assert.equal(await page.eval('document.querySelector(".about-story").classList.contains("about-story--parallax-enabled")'), true);
    await sleep(1100);
    const titleFrames = await page.eval(`document.querySelector('#about-title').getAnimations().find(a=>a.animationName==='about-story-enter')?.effect.getKeyframes().map(f=>f.transform)`);
    assert.ok(titleFrames?.includes('translateY(18px)'), `Unexpected title entry: ${JSON.stringify(titleFrames)}`);
    const bookBefore = await page.eval('getComputedStyle(document.querySelector(".about-story__book--main")).translate');
    await sleep(250);
    assert.notEqual(await page.eval('getComputedStyle(document.querySelector(".about-story__book--main")).translate'), bookBefore);
    assert.equal(await page.eval('document.querySelectorAll(".about-story__kanji-field > span").length'), 14);
    const glyphBefore = await page.eval('getComputedStyle(document.querySelector(".about-story__kanji-field > span")).transform');
    await sleep(300);
    assert.notEqual(await page.eval('getComputedStyle(document.querySelector(".about-story__kanji-field > span")).transform'), glyphBefore, 'Kanji stopped floating');
    const textTop = await page.eval('document.querySelector("#about-title").getBoundingClientRect().top+scrollY');
    const pageHeight = await page.eval('document.documentElement.scrollHeight');
    const backgroundBefore = await page.eval('parseFloat(document.querySelector(".about-story__kanji-field").style.getPropertyValue("--about-parallax-y"))');
    await page.eval('window.scrollTo({top:100,behavior:"instant"});true');
    await sleep(200);
    const backgroundAfter = await page.eval('parseFloat(document.querySelector(".about-story__kanji-field").style.getPropertyValue("--about-parallax-y"))');
    assert.ok(backgroundAfter > backgroundBefore && backgroundAfter - backgroundBefore < 8, `Parallax too strong or static: ${backgroundBefore} -> ${backgroundAfter}`);
    assert.ok(Math.abs((await page.eval('document.querySelector("#about-title").getBoundingClientRect().top+scrollY')) - textTop) < 1, 'Parallax moved the title');
    assert.equal(await page.eval('document.documentElement.scrollHeight'), pageHeight, 'Motion changed page layout');
    assert.equal(await page.eval('(() => {const start=window.__aboutRafCalls;for(let i=0;i<20;i++)window.dispatchEvent(new Event("scroll"));return window.__aboutRafCalls-start})()'), 1, 'Scroll events did not share one animation frame');
    await sleep(200);
    const idleFrames = await page.eval('window.__aboutRafCalls');
    await sleep(250);
    assert.equal(await page.eval('window.__aboutRafCalls'), idleFrames, 'A JavaScript animation loop is still running while idle');
    console.log('PASS: 18px hero entry, subtle book motion, bounded desktop parallax, stable layout and no idle frame loop');

    // Focusing content below the fold must reveal it immediately, including without scrolling.
    await page.eval('document.querySelector(".about-story__closing .primary-btn").focus({preventScroll:true});true');
    assert.equal(await page.eval('getComputedStyle(document.querySelector(".about-story__closing")).opacity'), '1');
    await page.eval('document.activeElement.blur();true');
    const sections = ['manifesto', 'reading', 'paths', 'faq', 'closing'];
    for (const section of sections) {
        await page.eval(`window.scrollTo({top:document.querySelector('.about-story__${section}').getBoundingClientRect().top+scrollY-160,behavior:'instant'});true`);
        await page.until(`document.querySelector('.about-story__${section}').classList.contains('about-reveal-visible') && Number(getComputedStyle(document.querySelector('.about-story__${section}')).opacity)>.999`, `Section ${section} did not reveal`);
    }
    await page.until('getComputedStyle(document.querySelector(".about-story__book--main")).animationPlayState==="paused"', 'Offscreen books kept animating');
    assert.equal(await page.eval('getComputedStyle(document.querySelector(".about-story__kanji-field > span")).animationPlayState'), 'paused');
    await page.eval('window.scrollTo({top:0,behavior:"instant"});true');
    assert.equal(await page.eval('document.querySelectorAll(".about-reveal-pending").length'), 0, 'Revealed content was hidden again');
    await page.eval(`document.querySelector('.about-story__actions .about-story__text-button').click();true`);
    await page.until('document.activeElement.id==="about-reading-guide" && scrollY>400', 'Reading guide shortcut lost focus or scroll');
    await page.eval(`document.querySelector('.about-story__paper-button[data-swatch="charcoal"]').click();document.querySelector('[aria-label="Tăng cỡ chữ"]').click();true`);
    await page.until('document.querySelector(".about-story__reader").dataset.paper==="charcoal" && getComputedStyle(document.querySelector(".about-story__reader-excerpt")).fontSize==="20px"', 'Reader preview controls stopped working');
    await page.eval('document.querySelector(".about-story__questions summary").click();true');
    assert.equal(await page.eval('document.querySelector(".about-story__questions details").open'), true);
    console.log('PASS: one-time section reveals, keyboard focus, reading-guide jump, reader controls and FAQ');

    for (const theme of ['washi', 'sepia', 'charcoal']) {
        await page.eval(`document.body.className='theme-${theme}';window.scrollTo({top:0,behavior:'instant'});true`);
        for (const width of [1440, 1024, 992, 768, 390, 320]) {
            await page.resize(width);
            await sleep(150);
            const viewport = await page.eval('({layout:innerWidth,visual:visualViewport.width,scroll:document.documentElement.scrollWidth})');
            assert.ok(viewport.layout <= width + 1 && viewport.visual <= width + 1 && viewport.scroll <= width + 1, `${theme} overflow at ${width}: ${JSON.stringify(viewport)}`);
            assert.deepEqual(await page.clipped('.about-story button, .about-story a, .about-story summary'), [], `${theme} clipped controls at ${width}`);
            if (width < 1024) {
                assert.equal(await page.eval('document.querySelector(".about-story").classList.contains("about-story--parallax-enabled")'), false);
                assert.equal(await page.eval('getComputedStyle(document.querySelector(".about-story__kanji-field")).translate'), 'none');
            }
            if ([1440, 390].includes(width)) await page.shot(`${theme}-hero-${width}`);
        }
    }
    console.log('PASS: three themes at 320–1440px, no clipping/viewport zoom and no parallax on narrow screens');

    const mobile = await open('/about', { guest: true, width: 390, script: countFrames });
    await mobile.wait('.about-story--motion-ready');
    await sleep(200);
    const mobileFrames = await mobile.eval('window.__aboutRafCalls');
    await mobile.eval('window.scrollTo({top:600,behavior:"instant"});true');
    await sleep(200);
    assert.equal(await mobile.eval('window.__aboutRafCalls'), mobileFrames, 'Mobile scrolling scheduled parallax frames');
    await mobile.motion('reduce');
    await mobile.until('!document.querySelector(".about-story--motion-ready") && !document.querySelector(".about-reveal-pending")', 'Live reduced-motion change left content hidden');
    assert.equal(await mobile.eval('document.querySelector(".about-story").getAnimations({subtree:true}).filter(a=>a.playState==="running").length'), 0);
    assert.equal(await mobile.eval('document.querySelector(".about-story__questions details").open'), false);
    const reduced = await open('/about', { guest: true, reducedMotion: true });
    await reduced.wait('.about-story');
    assert.equal(await reduced.eval('document.querySelectorAll(".about-reveal-pending").length'), 0);
    assert.equal(await reduced.eval('document.querySelector(".about-story").getAnimations({subtree:true}).filter(a=>a.playState==="running").length'), 0);
    await reduced.shot('reduced-motion');
    console.log('PASS: no mobile scroll frame loop, reduced motion on load/live');

    await page.eval('window.__oldAbout=document.querySelector(".about-story");document.querySelector(".about-story__closing .primary-btn").click();true');
    await page.until('location.pathname==="/explore" && !document.querySelector(".about-story")', 'Closing CTA navigation failed');
    assert.equal(await page.eval('window.__oldAbout.classList.contains("about-story--motion-ready")'), false);
    assert.equal(await page.eval('[...window.__oldAbout.querySelectorAll("[data-about-parallax]")].every(e=>!e.style.getPropertyValue("--about-parallax-y"))'), true);
    console.log('PASS: navigation and animation cleanup');
    await page.close(); await mobile.close(); await reduced.close();
});
