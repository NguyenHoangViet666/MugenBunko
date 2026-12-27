import assert from 'node:assert/strict';
import { withBrowser, sleep } from './support/browser.mjs';

await withBrowser({ artifacts: 'auth' }, async ({ fixture, open }) => {
    const page = await open('/login?returnTo=%2Fnovel%2F1', { guest: true });
    await page.wait('.auth-login');
    assert.equal(await page.eval("Boolean(document.querySelector('.modal-overlay, .app-header'))"), false);
    await page.set('#login-username', 'missing_reader'); await page.set('#login-password', 'WrongPassword1!');
    await page.eval("document.querySelector('.auth-form').requestSubmit();true");
    await page.wait('.auth-error');
    assert.equal(await page.eval("document.querySelector('#login-username').value"), 'missing_reader');
    assert.equal(await page.eval("document.querySelector('#login-password').value"), 'WrongPassword1!');
    await page.click('Hiện'); assert.equal(await page.eval("document.querySelector('#login-password').type"), 'text');
    await page.eval("document.querySelector('.auth-switch a').click();true"); await page.wait('.auth-register');
    assert.ok((await page.path()).startsWith('/register?returnTo='));
    await page.eval('history.back();true'); await page.wait('.auth-login');
    assert.equal(await page.eval("document.querySelector('#login-username').value"), 'missing_reader');
    await page.eval('history.forward();true'); await page.wait('.auth-register');
    console.log('PASS: login/register have separate routes, preserve entered fields across mode switches, and support Back/Forward');

    await page.set('#register-username', 'auth_page_reader');
    await page.set('#register-displayname', 'Độc giả trang mới');
    await page.set('#register-email', 'auth-page-reader@example.test');
    await page.set('#register-password', 'SecurePassword123!');
    await page.set('#register-confirm-password', 'DifferentPassword1!');
    await page.click('Gửi mã xác thực');
    await page.until("document.querySelector('#register-otp').value.length === 6", 'Development OTP not filled');
    assert.match(await page.eval("document.querySelector('#auth-otp-notice').textContent"), /Chưa gửi email thật/);
    assert.ok(await page.eval("[...document.querySelectorAll('button')].some(b => b.disabled && b.textContent.includes('Gửi lại sau'))"));
    await page.eval("document.querySelector('.auth-form').requestSubmit();true"); await page.wait('.auth-error');
    assert.match(await page.eval("document.querySelector('.auth-error').textContent"), /chưa khớp/);
    await page.set('#register-confirm-password', 'SecurePassword123!');
    await page.eval("window.authRequestCount=0;window.authOriginalFetch=window.fetch;window.fetch=async(...args)=>{if(String(args[0]).endsWith('/auth/register')){window.authRequestCount++;await new Promise(resolve=>setTimeout(resolve,500));}return window.authOriginalFetch(...args);};true");
    await page.eval("document.querySelector('.auth-form').requestSubmit();document.querySelector('.auth-form').requestSubmit();true");
    await page.until("JSON.parse(localStorage.getItem('mugen_session')||'null')?.username==='auth_page_reader'", 'Registration did not sign in');
    await page.wait('.detail-actions');
    assert.equal(await page.path(), '/novel/1');
    assert.equal(await page.eval('window.authRequestCount'), 1);
    assert.equal(await page.eval("localStorage.getItem('mugen_token')"), null);
    assert.equal(await page.eval("document.cookie.includes('mugen_auth')"), false);
    assert.equal(await page.eval("Object.values(localStorage).some(value=>value.includes('SecurePassword123!'))"), false);
    await page.eval('window.fetch=window.authOriginalFetch;true');
    console.log('PASS: email OTP, password confirmation and duplicate-submit guard create a cookie session and return to the originating novel');

    const logout = async () => {
        await page.eval("document.querySelector('.app-header button[title=\"Đăng xuất\"]').click();true");
        await page.until("localStorage.getItem('mugen_session')===null", 'Logout did not complete');
    };
    let activePassword = 'SecurePassword123!';
    const login = async () => {
        await page.set('#login-username', 'auth-page-reader@example.test');
        await page.set('#login-password', activePassword);
        await page.eval("document.querySelector('.auth-form').requestSubmit();true");
    };
    await logout();
    await page.visit('/library'); await page.wait('.auth-login');
    assert.equal(await page.path(), '/login?returnTo=%2Flibrary');
    await page.reload(); await page.wait('.auth-login');
    await login(); await page.wait('.personal-library'); assert.equal(await page.path(), '/library');
    await page.visit('/register'); await page.wait('.app-header');
    await page.waitPath('/');
    console.log('PASS: protected routes retain their destination across reload, email login resumes the library and signed-in visits leave auth pages');

    // Session expiry on a protected route should retain that route for the next login.
    await page.visit('/library'); await page.wait('.personal-library');
    const id = await page.eval("JSON.parse(localStorage.getItem('mugen_session')).id");
    await page.eval("fetch('/api/auth/logout',{method:'POST'}).then(()=>true)");
    await page.reload(); await page.wait('.auth-login');
    assert.equal(await page.path(), '/login?returnTo=%2Flibrary');
    await login(); await page.wait('.personal-library');
    assert.equal(await page.eval(`fetch('/api/auth/refresh/${id}').then(r=>r.status)`), 200);
    await logout();
    await page.visit('/login?returnTo=https%3A%2F%2Fexample.com'); await page.wait('.auth-login');
    await login(); await page.wait('.app-header');
    assert.equal(await page.path(), '/');
    assert.equal(new URL(await page.eval('location.href')).origin, new URL(fixture.url).origin);
    console.log('PASS: expired sessions resume the protected route and external return URLs cannot redirect the browser');

    await logout();
    await page.visit('/login'); await page.wait('.auth-login');
    await page.block('/api/auth/login');
    await login(); await page.wait('.auth-error');
    assert.equal(await page.eval("document.querySelector('#login-password').value"), 'SecurePassword123!');
    await page.unblock();
    console.log('PASS: connection errors appear inline and retain the entered credentials for retry');
    await page.reload(); await page.wait('.auth-login');

    await page.visit('/login?returnTo=%2Flibrary'); await page.wait('.auth-login');
    await page.eval("document.querySelector('.auth-forgot-link a').click();true"); await page.wait('.auth-forgot-password');
    assert.equal(await page.path(), '/forgot-password?returnTo=%2Flibrary');
    await page.reload(); await page.wait('.password-recovery-form');
    await page.set('#recovery-email', 'auth-page-reader@example.test');
    await page.eval("document.querySelector('.password-recovery-form').requestSubmit();true");
    await page.wait('#recovery-otp');
    await page.until("document.querySelector('#recovery-otp').value.length===6", 'Recovery OTP was not filled');
    await page.set('#recovery-password', 'RecoveredInBrowser123!');
    await page.set('#recovery-confirm-password', 'NotTheSame123!');
    await page.eval("document.querySelector('.password-recovery-form').requestSubmit();true"); await page.wait('.auth-error');
    assert.match(await page.eval('document.querySelector(".auth-error").textContent'), /chưa khớp/);
    await page.set('#recovery-confirm-password', 'RecoveredInBrowser123!');
    await page.block('/api/auth/reset-password');
    await page.eval("document.querySelector('.password-recovery-form').requestSubmit();true");
    await page.until("!document.querySelector('.password-recovery-form fieldset').disabled", 'Recovery failed to release busy state');
    assert.match(await page.eval('document.querySelector(".auth-error").textContent'), /Không thể kết nối/);
    assert.equal(await page.eval("document.querySelector('#recovery-password').value"), 'RecoveredInBrowser123!');
    await page.unblock();
    for (const width of [1440, 390, 320]) {
        await page.resize(width, 1050);
        await sleep(120);
        assert.ok(await page.eval('document.documentElement.scrollWidth<=innerWidth'), `Recovery form overflow at ${width}`);
        if (width !== 320) await page.shot(`recovery-step-two-${width}`);
    }
    await page.resize(1440, 1050);
    await page.eval("window.passwordRequestCount=0;window.passwordOriginalFetch=window.fetch;window.fetch=async(...args)=>{if(String(args[0]).endsWith('/auth/reset-password')){window.passwordRequestCount++;await new Promise(resolve=>setTimeout(resolve,300));}return window.passwordOriginalFetch(...args);};document.querySelector('.password-recovery-form').requestSubmit();document.querySelector('.password-recovery-form').requestSubmit();true");
    await page.wait('.auth-success');
    assert.equal(await page.eval('window.passwordRequestCount'), 1);
    assert.equal(await page.eval("localStorage.getItem('mugen_session')"), null);
    await page.eval("window.fetch=window.passwordOriginalFetch;document.querySelector('.auth-success a').click();true"); await page.wait('.auth-login');
    assert.equal(await page.eval("document.querySelector('#login-password').value"), '');
    activePassword = 'RecoveredInBrowser123!';
    await login(); await page.wait('.personal-library');
    assert.equal(await page.path(), '/library');
    console.log('PASS: recovery deep link/reload, email OTP, confirmation, failed-request preservation, one-use submit and login with the new password');

    await page.visit('/profile?tab=settings'); await page.wait('.change-password-form');
    await page.set('#change-current-password', 'WrongCurrent123!');
    await page.set('#change-password', 'ChangedInBrowser123!');
    await page.set('#change-confirm-password', 'ChangedInBrowser123!');
    await page.eval("document.querySelector('.change-password-form').requestSubmit();true"); await page.wait('.password-security .auth-error');
    assert.match(await page.eval('document.querySelector(".password-security .auth-error").textContent'), /hiện tại chưa đúng/);
    assert.equal(await page.eval("JSON.parse(localStorage.getItem('mugen_session')).username"), 'auth_page_reader');
    await page.set('#change-current-password', activePassword);
    for (const width of [1440, 390, 320]) {
        await page.resize(width, 1050);
        await sleep(120);
        const clipped = await page.eval("[...document.querySelectorAll('.password-security input,.password-security button')].filter(e=>e.getClientRects().length).filter(e=>e.getBoundingClientRect().left<0||e.getBoundingClientRect().right>innerWidth).map(e=>e.id||e.textContent)");
        assert.deepEqual(clipped, [], `Password change controls at ${width}`);
        if (width !== 320) { await page.eval("document.querySelector('.password-security').scrollIntoView({block:'start'});true"); await page.shot(`change-password-${width}`); }
    }
    await page.resize(1440, 1050);
    await page.eval("document.querySelector('.change-password-form').requestSubmit();document.querySelector('.change-password-form').requestSubmit();true");
    await page.wait('.auth-login');
    assert.match(await page.eval('document.querySelector(".auth-recovery-notice").textContent'), /Đã đổi mật khẩu/);
    assert.equal(await page.eval("localStorage.getItem('mugen_session')"), null);
    assert.equal(await page.path(), '/login?returnTo=%2Fprofile%3Ftab%3Dsettings');
    activePassword = 'ChangedInBrowser123!';
    await login(); await page.wait('.change-password-form');
    assert.equal(await page.eval("Object.values(localStorage).some(value=>value.includes('RecoveredInBrowser123!')||value.includes('ChangedInBrowser123!'))"), false);
    await logout();
    console.log('PASS: profile password change, wrong-current-password feedback, mobile form, sign-out and reauthentication');

    for (const mode of ['login', 'register', 'forgot-password']) {
        await page.visit(`/${mode}`); await page.wait(`.auth-${mode}`);
        for (const theme of ['washi', 'sepia', 'charcoal']) {
            for (let step = 0; step < 3; step++) {
                if (await page.eval(`document.body.classList.contains('theme-${theme}')`)) break;
                await page.eval("document.querySelector('.auth-theme-button').click();true"); await sleep(100);
            }
            assert.equal(await page.eval(`document.body.classList.contains('theme-${theme}')`), true);
            for (const width of [1440, 768, 390, 320]) {
                await page.resize(width, 1050);
                await sleep(200);
                const clipped = await page.eval(`(() => [...document.querySelectorAll('.auth-page input, .auth-page button, .auth-header a, .auth-switch a')]
                    .filter(e=>e.getClientRects().length).map(e=>({text:e.id||e.textContent,rect:e.getBoundingClientRect()})).filter(e=>e.rect.left<-.5||e.rect.right>${width}+.5).map(e=>e.text))()`);
                assert.deepEqual(clipped, [], `${mode} ${theme} at ${width}px`);
                if (width === 1440 || width === 390) await page.shot(`${mode}-${theme}-${width}`);
            }
        }
    }
    await page.close();
    console.log('PASS: login, registration and recovery fit 320–1440px in all three themes');
});
