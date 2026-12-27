import { Router, Request, Response } from 'express';
import db from '../db.js';
import { authenticateToken, optionalAuthentication, AuthenticatedRequest } from '../middleware/auth.js';
import { checkRole } from '../middleware/roles.js';
import { cleanHtml } from '../utils/html.js';

const router = Router();

// Get global events
router.get('/', optionalAuthentication, async (req: AuthenticatedRequest, res: Response) => {
    try {
        const list = await db.query<any[]>("SELECT id, title, description, status, content, DATE_FORMAT(created_at, '%d/%m/%Y') as date FROM events WHERE (status IN ('published', 'active') OR ? = 1) ORDER BY created_at DESC LIMIT 100", [req.user?.roles.includes('admin') || false]);
        res.json(list.map(event => ({ ...event, content: cleanHtml(event.content || '') })));
    } catch (err) {
        res.status(500).json({ error: "Lỗi tải sự kiện." });
    }
});

router.use(authenticateToken, checkRole('admin'));

const statuses = ['draft', 'published', 'active', 'archived'];
function eventFields(body: any) {
    const { title, description, content = '', status = 'draft' } = body || {};
    if (typeof title !== 'string' || !title.trim() || title.length > 255 || typeof description !== 'string' || description.length > 5000
        || typeof content !== 'string' || content.length > 200000 || !statuses.includes(status)) return null;
    return { title: title.trim(), description, content: cleanHtml(content), status };
}
const invalid = { error: 'Thông tin sự kiện không hợp lệ.' };

// Create global event (Admin only)
router.post('/', async (req: Request, res: Response) => {
    const event = eventFields(req.body);
    if (!event) return res.status(400).json(invalid);
    try {
        const id = await db.transaction(async connection => {
            if (event.status === 'active') await connection.execute("UPDATE events SET status = 'draft' WHERE status = 'active'");
            const [result] = await connection.execute<any>('INSERT INTO events (title, description, status, content) VALUES (?, ?, ?, ?)', [event.title, event.description, event.status, event.content]);
            return result.insertId;
        });
        res.json({ success: true, eventId: id });
    } catch {
        res.status(500).json({ error: 'Lỗi tạo sự kiện.' });
    }
});

// Update event details or status (Admin only). Trang chủ chỉ hiện một sự kiện nên bật cái này là hạ cái kia.
router.put('/:id', async (req: Request, res: Response) => {
    const event = eventFields(req.body);
    if (!event) return res.status(400).json(invalid);
    try {
        const found = await db.transaction(async connection => {
            const [rows] = await connection.execute<any[]>('SELECT id FROM events WHERE id = ? FOR UPDATE', [req.params.id]);
            if (!rows.length) return false;
            if (event.status === 'active') await connection.execute("UPDATE events SET status = 'draft' WHERE status = 'active' AND id <> ?", [req.params.id]);
            await connection.execute('UPDATE events SET title = ?, description = ?, status = ?, content = ? WHERE id = ?', [event.title, event.description, event.status, event.content, req.params.id]);
            return true;
        });
        if (!found) return res.status(404).json({ error: 'Sự kiện không còn tồn tại.' });
        res.json({ success: true });
    } catch {
        res.status(500).json({ error: 'Lỗi cập nhật sự kiện.' });
    }
});

// Delete global event
router.delete('/:id', async (req: Request, res: Response) => {
    try {
        await db.query("DELETE FROM events WHERE id = ?", [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: "Lỗi xóa sự kiện." });
    }
});

export default router;
