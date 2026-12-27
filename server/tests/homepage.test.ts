import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { startFixture } from './fixture.js';

describe('Trang chủ: truyện ghim và sự kiện', () => {
    let fixture: Awaited<ReturnType<typeof startFixture>>;
    const request = async (route: string, method = 'GET', body?: unknown, userId?: number) => {
        const response = await fetch(`${fixture.url}/api${route}`, { method, headers: {
            ...(body ? { 'Content-Type': 'application/json' } : {}),
            ...(userId ? { Authorization: `Bearer ${fixture.token(userId)}` } : {}),
        }, ...(body ? { body: JSON.stringify(body) } : {}) });
        return { status: response.status, data: await response.json() };
    };
    const firstOnShelf = async () => (await request('/novels/home')).data.featured[0];
    before(async () => {
        fixture = await startFixture();
        await fixture.db.query("INSERT INTO user_roles (user_id, role) VALUES (2, 'admin')");
        await fixture.db.query("UPDATE chapters SET status = 'published' WHERE id = 3");
        await fixture.db.query('UPDATE novels SET `reads` = IF(id = 1, 900, 1)');
    });
    after(async () => { await fixture?.close(); });

    it('đưa truyện được ghim lên đầu kệ cho mọi người, bỏ ghim thì về xếp theo lượt đọc', async () => {
        assert.equal(await firstOnShelf(), 1);
        assert.equal((await request('/admin/featured', 'PUT', { novelId: 2 }, 2)).status, 200);
        assert.equal((await request('/admin/featured', 'GET', undefined, 2)).data.novelId, 2);
        assert.equal(await firstOnShelf(), 2);
        assert.equal((await request('/admin/featured', 'PUT', { novelId: null }, 2)).status, 200);
        assert.equal(await firstOnShelf(), 1);
    });

    it('chỉ quản trị viên được ghim, và chỉ ghim truyện đọc được', async () => {
        assert.equal((await request('/admin/featured', 'PUT', { novelId: 2 })).status, 401);
        assert.equal((await request('/admin/featured', 'PUT', { novelId: 2 }, 3)).status, 403);
        assert.equal((await request('/admin/featured', 'PUT', { novelId: 'x' }, 2)).status, 400);
        assert.equal((await request('/admin/featured', 'PUT', { novelId: 9999 }, 2)).status, 404);
        await fixture.db.query("UPDATE chapters SET status = 'draft' WHERE id = 3");
        assert.equal((await request('/admin/featured', 'PUT', { novelId: 2 }, 2)).status, 404);
    });

    it('chỉ giữ một sự kiện đang hiển thị', async () => {
        const event = (title: string, status: string) => ({ title, description: 'Mô tả ngắn', content: '<p>Nội dung</p>', status });
        const first = await request('/events', 'POST', event('Sự kiện một', 'active'), 2);
        const second = await request('/events', 'POST', event('Sự kiện hai', 'active'), 2);
        const active = async () => (await fixture.db.query<Array<{ id: number }>>("SELECT id FROM events WHERE status = 'active'")).map(row => row.id);
        assert.deepEqual(await active(), [second.data.eventId]);
        assert.equal((await request(`/events/${first.data.eventId}`, 'PUT', event('Sự kiện một', 'active'), 2)).status, 200);
        assert.deepEqual(await active(), [first.data.eventId]);
        assert.equal((await request('/events/9999', 'PUT', event('Không có', 'active'), 2)).status, 404);
        assert.deepEqual(await active(), [first.data.eventId], 'Sửa sự kiện không tồn tại không được tắt sự kiện đang chạy');
    });
});
