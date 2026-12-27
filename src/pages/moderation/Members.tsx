import { api } from '../../api/client';
import { useFeedback } from '../../state/feedback';
import { useSession } from '../../state/session';
import type { User } from '../../types';
import { getTierName } from '../../../shared/levels';
import { roleNames } from '../../../shared/roles';
import { ListEnd, ListToolbar, MemberName } from '../staff/ListParts';
import { useListView } from '../staff/useListView';
import type { Staff } from '../staff/useStaff';

const statuses = [['all', 'Tất cả trạng thái'], ['active', 'Hoạt động'], ['suspended', 'Đã khóa']] as const;

/** Tài khoản không phải quản trị viên; chỉ quản trị viên được khóa và mở khóa. */
export function Members({ staff }: { staff: Staff }) {
    const { user: me, hasRole } = useSession();
    const { confirm } = useFeedback();
    const admin = hasRole('admin');
    const members = staff.users.filter(member => !member.roles.includes('admin') && member.id !== me?.id);
    const view = useListView<User>(members, member => `${member.displayname} ${member.username}`, (member, status) => member.status === status);
    const toggle = async (member: User) => {
        const locking = member.status !== 'suspended';
        if (!await confirm(`${locking ? 'Khóa' : 'Mở khóa'} tài khoản @${member.username}?`)) return;
        await staff.run('Đang cập nhật tài khoản', `${locking ? 'Đã khóa' : 'Đã mở khóa'} @${member.username}.`,
            () => api(`/admin/users/${member.id}/status`, { method: 'POST', body: { status: locking ? 'suspended' : 'active' }, fallback: 'Không thể thay đổi trạng thái tài khoản.' }));
    };
    return <>
        <ListToolbar view={view} label="tài khoản" placeholder="Tìm tên hoặc @username" filter={{ label: 'Trạng thái', name: 'Lọc trạng thái tài khoản kiểm duyệt', options: statuses }} />
        <p className="admin-list-note">{admin ? 'Khóa tài khoản sẽ ngăn thành viên đăng nhập và tương tác.' : 'Chỉ quản trị viên được khóa và mở khóa tài khoản.'}</p>
        {view.total > 0 && <table className="admin-table mod-users-table">
            <caption className="sr-only">Tài khoản trong khu vực kiểm duyệt</caption>
            <thead><tr><th scope="col">Thành viên</th><th scope="col">Trạng thái</th><th scope="col">Vai trò</th>{admin && <th scope="col">Thao tác</th>}</tr></thead>
            <tbody>{view.visible.map(member => <tr key={member.id}>
                <td><MemberName name={member.displayname || member.username} detail={`@${member.username}, ${getTierName(member.level)}`} /></td>
                <td><span className={`admin-status ${member.status === 'suspended' ? 'is-attention' : ''}`}>{member.status === 'suspended' ? 'Đã khóa' : 'Hoạt động'}</span></td>
                <td>{member.roles.map(role => roleNames[role]).join(', ')}</td>
                {admin && <td><button type="button" className="outline-btn small" disabled={staff.locked} aria-label={`${member.status === 'suspended' ? 'Mở khóa' : 'Khóa'} @${member.username}`} onClick={() => void toggle(member)}>
                    {member.status === 'suspended' ? 'Mở khóa' : 'Khóa tài khoản'}</button></td>}
            </tr>)}</tbody>
        </table>}
        <ListEnd view={view} label="tài khoản" ready={staff.ready} empty={{ title: 'Chưa có tài khoản để tra cứu', description: 'Thành viên mới đăng ký sẽ xuất hiện tại đây.' }} />
    </>;
}
