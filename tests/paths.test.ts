import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { authPath, pathFromLegacyHash, paths, safeReturnPath } from '../src/app/paths.ts';

const returnTo = (href: string) => new URL(href, 'https://example.test').searchParams.get('returnTo');

describe('Đường dẫn của web', () => {
    it('giữ lại trang đang xem khi chuyển sang đăng nhập', () => {
        for (const target of ['/library', '/studio', '/novel/12/reader/3', '/forum?post=42', '/profile/nguy%E1%BB%85n', '/rules', '/rules?section=3', '/explore?genre=Slice+of+Life']) {
            for (const mode of ['login', 'register', 'forgot-password'] as const) assert.equal(returnTo(authPath(mode, target)), target);
        }
        assert.equal(authPath('login'), '/login');
    });
    it('từ chối trang ngoài, vòng lặp đăng nhập và đường dẫn hỏng', () => {
        for (const target of ['https://example.com', '//example.com', '/\\example.com', '/login', '/forgot-password', '/register?returnTo=/login', '/profile/%zz', '/profile/a\\b', '/novel/1/reader/-2', 'javascript:alert(1)', '/explore?q=a#//x']) {
            assert.equal(safeReturnPath(target), '/', target);
        }
    });
    it('đổi link kiểu cũ có dấu # sang đường dẫn mới', () => {
        assert.equal(pathFromLegacyHash('#/novel/12/reader/3'), '/novel/12/reader/3');
        assert.equal(pathFromLegacyHash('#/forum?post=42'), '/forum?post=42');
        assert.equal(pathFromLegacyHash('#/login?returnTo=%23%2Flibrary'), '/login?returnTo=%2Flibrary');
        assert.equal(pathFromLegacyHash('#/login?returnTo=https%3A%2F%2Fexample.com'), '/login');
        assert.equal(pathFromLegacyHash('#//example.com'), '/');
        assert.equal(pathFromLegacyHash('#rule-3'), null);
        assert.equal(pathFromLegacyHash(''), null);
    });
    it('chỉ ghi lên địa chỉ những bộ lọc khác mặc định', () => {
        assert.equal(paths.explore(), '/explore');
        assert.equal(paths.explore({ genre: 'Tất cả', type: 'all', sort: 'reads', q: '  ' }), '/explore');
        assert.equal(paths.explore({ genre: 'Fantasy', sort: 'new' }), '/explore?genre=Fantasy&sort=new');
    });
});
