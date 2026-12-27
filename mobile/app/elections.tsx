import { useEffect, useState } from 'react';
import type { ElectionDetail, ElectionRules, ElectionSummary } from '../../shared/elections';
import { electionStatus } from '../../shared/elections';
import { Candidates } from '@/components/elections/Candidates';
import type { Desk, Editor } from '@/components/elections/desk';
import { EditorSheet } from '@/components/elections/EditorSheet';
import { Overview } from '@/components/elections/Overview';
import { AdminRecords, Complaints } from '@/components/elections/Records';
import { Ballot, Nominations, Results } from '@/components/elections/Voting';
import { Actions, Button, Choices, Empty, Notice, Screen, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useResource } from '@/hooks/useResource';
import { useTask } from '@/hooks/useTask';
import api from '@/services/api/client';
import { formatDateInput } from '@/utils/dateInput';

const DAY = 86_400_000;

export default function ElectionsScreen() {
  const { user, hasRole } = useAuth();
  const { showToast } = useToast();
  const [selected, setSelected] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<Editor | null>(null);
  const { busy, error, run } = useTask();
  const admin = hasRole('admin');
  useDeadlineClock();
  const resource = useResource(async () => {
    const { data: list } = await api.get<{ elections: ElectionSummary[]; nextPage: number | null }>('/elections', { params: { page } });
    const id = selected || list.elections[0]?.id;
    const [detail, defaults] = await Promise.all([id ? api.get<ElectionDetail>(`/elections/${id}`).then(response => response.data) : null, admin ? api.get<ElectionRules>('/elections/defaults').then(response => response.data) : null]);
    return { ...list, detail, defaults };
  }, [selected, page, user?.id, admin]);
  const { data } = resource, detail = data?.detail;
  const disabled = busy || resource.loading || !!resource.error;
  const turn = (to: number) => { setPage(to); setSelected(null); };
  const editElection = (election?: ElectionSummary) => {
    const rules = election?.rules || data?.defaults;
    if (rules) setEditor({
      kind: 'election', title: election ? 'Sửa thể lệ' : 'Tạo kỳ bầu chọn', path: election ? `/elections/${election.id}` : '/elections', method: election ? 'put' : 'post', extra: { rules },
      fields: { title: election?.title || '', description: election?.description || 'Cộng đồng bỏ phiếu tín nhiệm, hội đồng kiểm duyệt đánh giá riêng, quản trị viên bổ nhiệm và công khai lý do.',
        nomination: formatDateInput(election?.nominationClosesAt || Date.now() + 7 * DAY), voting: formatDateInput(election?.votingClosesAt || Date.now() + 14 * DAY) },
    });
  };
  const desk: Desk | null = detail ? {
    detail, userId: user?.id, admin, disabled, edit: setEditor,
    send: (path, body, method = 'post') => run(async () => { await api[method](path, body); showToast('Đã lưu.'); await resource.reload(); }),
  } : null;
  return <Screen title="Bầu kiểm duyệt viên" loading={resource.loading} error={resource.error} onRefresh={() => void resource.reload()}>
    <Txt muted>Cộng đồng bỏ phiếu tín nhiệm, hội đồng đánh giá riêng, quản trị viên bổ nhiệm và công khai lý do.</Txt>
    <Notice message={error} />
    {admin && <Button icon="plus" title="Tạo kỳ bầu chọn" disabled={disabled} onPress={() => editElection()} style={{ alignSelf: 'flex-start' }} />}
    {data && data.elections.length > 1 && <Choices label="Các kỳ" value={String(detail?.id)} options={data.elections.map(item => [String(item.id), `${item.title} (${electionStatus[item.status].toLocaleLowerCase('vi')})`] as const)} onChange={id => setSelected(Number(id))} />}
    {(page > 1 || !!data?.nextPage) && <Actions>{page > 1 && <Button title="Kỳ mới hơn" disabled={disabled} onPress={() => turn(page - 1)} />}{!!data?.nextPage && <Button title="Kỳ cũ hơn" disabled={disabled} onPress={() => turn(page + 1)} />}</Actions>}
    {data && !detail && <Empty icon="vote" title="Chưa có kỳ bầu chọn">Khi quản trị viên mở ứng cử, kỳ bầu chọn sẽ hiện ở đây.</Empty>}
    {desk && <>
      <Overview desk={desk} onEdit={() => editElection(desk.detail)} />
      <Nominations desk={desk} />
      <Ballot key={desk.detail.id} desk={desk} />
      <Results desk={desk} />
      <Candidates desk={desk} />
      <Complaints desk={desk} />
      <AdminRecords desk={desk} />
    </>}
    <EditorSheet editor={editor} scenario={detail?.rules.scenario} onClose={() => setEditor(null)} onSaved={async (saved, result) => {
      if (saved.kind === 'election' && result.id) setSelected(result.id);
      setEditor(null);
      showToast('Đã lưu.');
      await resource.reload();
    }} />
  </Screen>;
}

/** Vẽ lại đều đặn để các nút khóa theo hạn chót tự mở, tự đóng. */
function useDeadlineClock() {
  const [, tick] = useState(0);
  useEffect(() => { const timer = setInterval(() => tick(value => value + 1), 10_000); return () => clearInterval(timer); }, []);
}
