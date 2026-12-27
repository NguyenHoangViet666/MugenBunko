import { api } from '../../api/client';
import { useSession } from '../../state/session';
import type { User, UserRole } from '../../types';
import { getTierName } from '../../../shared/levels';
import { withRole } from '../../../shared/roles';
import { ListEnd, ListToolbar, MemberName } from '../staff/ListParts';
import { useListView } from '../staff/useListView';
import type { Staff } from '../staff/useStaff';

const filters = [['all', 'Tất cả tài khoản'], ['pending', 'Chờ quyền tác giả'], ['author', 'Tác giả'], ['moderator', 'Điều phối viên'], ['admin', 'Quản trị viên'], ['suspended', 'Đã khóa']] as const;
const grants = [['author', 'Tác giả'], ['moderator', 'Mod'], ['admin', 'Admin']] as const;
const requestNames: Record<string, string> = { approved: 'Đã duyệt', rejected: 'Đã từ chối' };
const matches = (user: User, choice: string) => choice === 'pending' ? user.author_request === 'pending' : choice === 'suspended' ? user.status === 'suspended' : user.roles.some(role => role === choice);

export function Accounts({ staff }: { staff: Staff }) {
    const { user: me } = useSession();
    const view = useListView<User>(staff.users, user => `${user.displayname} ${user.username}`, matches);
    const setRole = (user: User, role: UserRole, enabled: boolean) => staff.run('Đang cập nhật quyền', `Đã cập nhật vai trò của @${user.username}.`, () => api('/auth/update-roles', {
        method: 'POST', body: { userId: user.id, roles: withRole(user.roles, role, enabled) }, fallback: 'Không thể cập nhật vai trò.',
    }));
    const reject = (user: User) => staff.run('Đang từ chối yêu cầu', `Đã từ chối yêu cầu của @${user.username}.`, () => api('/auth/reject-author-request', { method: 'POST', body: { targetUserId: user.id }, fallback: 'Không thể từ chối yêu cầu.' }));

    return <>
        <ListToolbar view={view} label="tài khoản" placeholder="Tìm tên hoặc @username" filter={{ label: 'Lọc theo', name: 'Lọc tài khoản', options: filters }} />
        <p className="admin-list-note">Mọi tài khoản đều có quyền độc giả. Bạn không tự đổi được quyền của chính mình.</p>
        {view.total > 0 && <table className="admin-table admin-users-table">
            <caption className="sr-only">Danh sách tài khoản và phân quyền</caption>
            <thead><tr><th scope="col">Thành viên</th><th scope="col">Trạng thái</th><th scope="col">Phân quyền</th><th scope="col">Yêu cầu tác giả</th></tr></thead>
            <tbody>{view.visible.map(user => {
                const self = user.id === me?.id;
                const locked = self || staff.locked;
                return <tr key={user.id}>
                    <td><MemberName name={user.displayname || user.username} detail={`@${user.username}, ${getTierName(user.level)}`} note={self ? 'Bạn' : undefined} /></td>
                    <td><span className={`admin-status ${user.status === 'suspended' ? 'is-attention' : ''}`}>{user.status === 'suspended' ? 'Đã khóa' : 'Hoạt động'}</span></td>
                    <td><fieldset className="admin-role-options" disabled={locked}><legend className="sr-only">Vai trò của @{user.username}</legend>
                        {grants.map(([role, label]) => <label key={role}><input type="checkbox" aria-label={`${label} @${user.username}`} checked={user.roles.includes(role)}
                            disabled={(role === 'moderator' && user.roles.includes('admin')) || (role === 'admin' && user.roles.includes('moderator'))}
                            onChange={event => void setRole(user, role, event.target.checked)} />{label}</label>)}</fieldset></td>
                    <td>{user.author_request === 'pending' ? <div className="admin-request-actions">
                        <button type="button" className="text-action" disabled={locked} onClick={() => void setRole(user, 'author', true)}>Duyệt<span className="sr-only"> @{user.username}</span></button>
                        <button type="button" className="admin-text-danger" disabled={locked} onClick={() => void reject(user)}>Từ chối<span className="sr-only"> @{user.username}</span></button>
                    </div> : <span className="admin-muted">{(user.author_request && requestNames[user.author_request]) || '—'}</span>}</td>
                </tr>;
            })}</tbody>
        </table>}
        <ListEnd view={view} label="tài khoản" ready={staff.ready} empty={{ title: 'Chưa có tài khoản', description: 'Danh sách thành viên sẽ xuất hiện tại đây.' }} />
    </>;
}
