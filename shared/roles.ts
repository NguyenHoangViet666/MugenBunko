// Vai trò của tài khoản, dùng chung cho web và app.
export type UserRole = 'reader' | 'author' | 'moderator' | 'admin';

export const roleNames: Record<UserRole, string> = { reader: 'Độc giả', author: 'Tác giả', moderator: 'Kiểm duyệt viên', admin: 'Quản trị viên' };

/** Đổi một vai trò; quản trị viên và kiểm duyệt viên không đi cùng nhau, độc giả luôn giữ. */
export function withRole(roles: UserRole[], role: UserRole, enabled: boolean): UserRole[] {
    if (!enabled) return role === 'reader' ? roles : roles.filter(item => item !== role);
    const conflict: UserRole | null = role === 'admin' ? 'moderator' : role === 'moderator' ? 'admin' : null;
    return [...new Set([...roles.filter(item => item !== conflict), role])];
}
