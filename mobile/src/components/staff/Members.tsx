import { useState } from 'react';
import { View } from 'react-native';
import { roleNames, withRole, type UserRole } from '../../../../shared/roles';
import { Actions, Avatar, Button, Check, Choices, Facts, Field, List, Notice, Sheet, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api/client';
import { confirmAction } from '@/utils/confirm';
import type { StaffAction } from './useStaffAction';

export interface Member { id: number; username: string; displayname: string; roles: UserRole[]; status: string; author_request?: string | null }

const filters = [['all', 'Tất cả'], ['pending', 'Xin làm tác giả'], ['staff', 'Ban quản trị'], ['suspended', 'Đã khóa']] as const;
const matches: Record<typeof filters[number][0], (member: Member) => boolean> = {
  all: () => true, pending: member => member.author_request === 'pending', staff: member => member.roles.some(role => role === 'admin' || role === 'moderator'), suspended: member => member.status === 'suspended',
};
const PAGE = 30;

export function Members({ members, staff }: { members: Member[]; staff: StaffAction }) {
  const { user, hasRole } = useAuth();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<typeof filters[number][0]>('all');
  const [limit, setLimit] = useState(PAGE);
  const [editing, setEditing] = useState<number | null>(null);
  const admin = hasRole('admin');
  const term = query.trim().toLocaleLowerCase('vi').replace(/^@/, '');
  const found = members.filter(member => matches[filter](member) && `${member.displayname} ${member.username}`.toLocaleLowerCase('vi').includes(term));
  const lock = (member: Member) => {
    const locking = member.status !== 'suspended';
    confirmAction(`${locking ? 'Khóa' : 'Mở khóa'} tài khoản @${member.username}?`, locking ? 'Khóa' : 'Mở khóa', () => void staff.act(() => api.post(`/admin/users/${member.id}/status`, { status: locking ? 'suspended' : 'active' }), `${locking ? 'Đã khóa' : 'Đã mở khóa'} @${member.username}.`), locking ? 'Người này không đăng nhập và tương tác được nữa.' : undefined);
  };
  const setRoles = (member: Member, roles: UserRole[]) => staff.act(() => api.post('/auth/update-roles', { userId: member.id, roles }), `Đã cập nhật quyền của @${member.username}.`);
  const target = members.find(member => member.id === editing);
  return <>
    <Field label="Tìm tài khoản" placeholder="Tên hoặc tên đăng nhập" value={query} onChangeText={value => { setQuery(value); setLimit(PAGE); }} autoCapitalize="none" autoCorrect={false} />
    <Choices label="Lọc" options={filters} value={filter} onChange={value => { setFilter(value); setLimit(PAGE); }} />
    <Txt kind="small" muted>{`${found.length} tài khoản`}</Txt>
    <List>{found.slice(0, limit).map(member => <View key={member.id} style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Avatar seed={member.username} name={member.displayname} size={40} />
        <View style={{ flex: 1 }}><Txt kind="strong">{member.displayname}</Txt><Facts items={[`@${member.username}`, member.roles.filter(role => role !== 'reader').map(role => roleNames[role]).join(', '), member.status === 'suspended' && 'Đã khóa']} /></View></View>
      {admin && member.id !== user?.id && <Actions>
        {member.author_request === 'pending' && <><Button kind="primary" title="Duyệt làm tác giả" label={`Duyệt @${member.username} làm tác giả`} disabled={staff.busy} onPress={() => void setRoles(member, withRole(member.roles, 'author', true))} />
          <Button title="Từ chối" label={`Từ chối yêu cầu của @${member.username}`} disabled={staff.busy} onPress={() => void staff.act(() => api.post('/auth/reject-author-request', { targetUserId: member.id }), 'Đã từ chối yêu cầu.')} /></>}
        <Button title="Đổi quyền" label={`Đổi quyền @${member.username}`} disabled={staff.busy} onPress={() => setEditing(member.id)} />
        <Button kind="danger" title={member.status === 'suspended' ? 'Mở khóa' : 'Khóa'} label={`${member.status === 'suspended' ? 'Mở khóa' : 'Khóa'} @${member.username}`} disabled={staff.busy} onPress={() => lock(member)} />
      </Actions>}
    </View>)}</List>
    {found.length > limit && <Button title="Xem thêm" onPress={() => setLimit(value => value + PAGE)} />}
    <Sheet title={`Quyền của @${target?.username || ''}`} visible={!!target} onClose={() => setEditing(null)}>{target && <>
      <Txt muted>Ai cũng có quyền độc giả. Quản trị viên không kiêm kiểm duyệt viên.</Txt>
      {(['author', 'moderator', 'admin'] as const).map(role => <Check key={role} label={roleNames[role]} checked={target.roles.includes(role)} disabled={staff.busy} onChange={enabled => void setRoles(target, withRole(target.roles, role, enabled))} />)}
      <Notice message={staff.error} />
    </>}</Sheet>
  </>;
}
