import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Library } from '@/components/staff/Library';
import { Members, type Member } from '@/components/staff/Members';
import { PendingChapters, type PendingChapter } from '@/components/staff/PendingChapters';
import { Reports, type ReportedComment } from '@/components/staff/Reports';
import { useStaffAction } from '@/components/staff/useStaffAction';
import { Actions, Button, Empty, Notice, Screen, Segmented } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useResource } from '@/hooks/useResource';
import api from '@/services/api/client';

interface Queue { pendingChapters: PendingChapter[]; reportedComments: ReportedComment[]; usersList: Member[] }

export default function ModerationScreen() {
  const { hasRole } = useAuth();
  if (!hasRole('admin', 'moderator')) return <Screen title="Kiểm duyệt"><Empty icon="lock" title="Chỉ dành cho ban quản trị">Tài khoản của bạn không có quyền mở trang này.</Empty></Screen>;
  return <Desk />;
}

function Desk() {
  const router = useRouter();
  const { hasRole } = useAuth();
  const { data, loading, error, reload } = useResource(async () => (await api.get<Queue>('/mod/dashboard')).data);
  const staff = useStaffAction(reload);
  const [tab, setTab] = useState<'chapters' | 'reports' | 'members' | 'library'>('chapters');
  const count = (items?: unknown[]) => items?.length ? ` (${items.length})` : '';
  return <Screen title={hasRole('admin') ? 'Quản trị' : 'Kiểm duyệt'} loading={loading} error={error} onRefresh={() => void reload()}>
    <Actions>
      {hasRole('admin') && <Button title="Sự kiện, quy định, thể loại" onPress={() => router.push('/manage')} />}
      <Button icon="vote" title="Hội đồng bầu chọn" onPress={() => router.push('/elections')} />
    </Actions>
    <Segmented label="Khu vực quản trị" value={tab} onChange={setTab} options={[['chapters', `Chờ duyệt${count(data?.pendingChapters)}`], ['reports', `Báo cáo${count(data?.reportedComments)}`], ['members', 'Tài khoản'], ['library', 'Truyện']]} />
    <Notice message={staff.error} />
    {data && tab === 'chapters' && <PendingChapters chapters={data.pendingChapters} staff={staff} />}
    {data && tab === 'reports' && <Reports reports={data.reportedComments} staff={staff} />}
    {data && tab === 'members' && <Members members={data.usersList} staff={staff} />}
    {tab === 'library' && <Library />}
  </Screen>;
}
