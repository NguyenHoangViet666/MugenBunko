import db from '../db.js';

/** Thông tin tài khoản gửi về cho chính chủ; mọi API trả về user đều dùng chung hình dạng này. */
export async function userSession(id: number, knownRoles?: string[]) {
    const users = await db.query<any[]>(`SELECT id, username, displayname, email, coins, level, xp, bio,
        avatar_seed AS avatarSeed, status, author_request, date_joined FROM users WHERE id = ?`, [id]);
    if (!users.length) return null;
    const [roles, bookmarks, notifications, follows] = await Promise.all([
        knownRoles ? Promise.resolve(knownRoles.map(role => ({ role }))) : db.query<any[]>('SELECT role FROM user_roles WHERE user_id = ?', [id]),
        db.query<any[]>('SELECT novel_id FROM bookmarks WHERE user_id = ?', [id]),
        db.query<any[]>("SELECT id, text, is_read AS `read`, DATE_FORMAT(created_at, '%d/%m/%Y') AS date FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 100", [id]),
        db.query<any[]>('SELECT u.username FROM follows f JOIN users u ON u.id = f.author_id WHERE f.follower_id = ? LIMIT 1000', [id]),
    ]);
    return { ...users[0], roles: roles.map(row => row.role), bookmarks: bookmarks.map(row => row.novel_id), notifications,
        followedAuthors: follows.map(row => row.username) };
}
