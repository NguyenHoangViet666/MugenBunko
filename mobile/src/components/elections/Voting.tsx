import { useState } from 'react';
import { View } from 'react-native';
import { Actions, Button, Card, Check, Facts, List, Txt } from '@/components/ui';
import { passed, type Desk } from './desk';

export function Nominations({ desk }: { desk: Desk }) {
  const { detail, disabled } = desk;
  if (detail.status !== 'nominations' || passed(detail.nominationClosesAt)) return null;
  const own = detail.candidates.find(candidate => candidate.userId === desk.userId);
  const canApply = !detail.applicationIssues.length && (!own || ['invited', 'submitted', 'eligible'].includes(own.status));
  const apply = () => desk.edit({
    kind: 'application', title: own?.status === 'invited' ? 'Đồng ý đề cử và nộp hồ sơ' : 'Hồ sơ ứng cử', method: own ? 'put' : 'post', path: `/elections/${detail.id}/candidates${own ? `/${own.id}` : ''}`,
    fields: { motivation: own?.motivation || '', experience: own?.experience || '', availability: own?.availability || '', scenarioAnswer: own?.scenarioAnswer || '' },
  });
  return <Card>
    <Txt kind="heading">Ứng cử và đề cử</Txt>
    {detail.applicationIssues.map(issue => <Txt key={issue} muted>{issue}</Txt>)}
    <Actions>
      {canApply && <Button kind="primary" title={own?.status === 'invited' ? 'Đồng ý đề cử' : own ? 'Chỉnh sửa hồ sơ' : 'Tự ứng cử'} disabled={disabled} onPress={apply} />}
      <Button title="Đề cử thành viên khác" disabled={disabled} onPress={() => desk.edit({ kind: 'invite', title: 'Đề cử thành viên', path: `/elections/${detail.id}/candidates`, method: 'post', fields: { nomineeUsername: '' } })} />
    </Actions>
  </Card>;
}

export function Ballot({ desk }: { desk: Desk }) {
  const { detail } = desk;
  // null: chưa đụng vào phiếu, hiện lựa chọn đã lưu trên máy chủ.
  const [choices, setChoices] = useState<number[] | null>(null);
  if (detail.status !== 'voting') return null;
  const ballot = choices || detail.myBallot, closed = desk.disabled || passed(detail.votingClosesAt);
  const save = async () => { if (await desk.send(`/elections/${detail.id}/ballot`, { candidateIds: ballot }, 'put')) setChoices(null); };
  return <Card>
    <Txt kind="heading">Phiếu cộng đồng</Txt>
    {!detail.canVote ? <Txt muted>Bạn không có trong danh sách cử tri đã chốt.</Txt> : <>
      <Txt muted>{`Chọn tối đa ${detail.rules.maxChoices} ứng viên. Không tự bầu cho mình.`}</Txt>
      {detail.candidates.filter(candidate => candidate.status === 'eligible').map(candidate => {
        const picked = ballot.includes(candidate.id);
        return <Check key={candidate.id} label={`${candidate.displayname} (@${candidate.username})`} checked={picked} disabled={closed || candidate.userId === desk.userId || (!picked && ballot.length >= detail.rules.maxChoices)}
          onChange={() => setChoices(picked ? ballot.filter(id => id !== candidate.id) : [...ballot, candidate.id])} />;
      })}
      <Button kind="primary" title="Lưu phiếu tín nhiệm" disabled={closed} onPress={() => void save()} />
    </>}
  </Card>;
}

export function Results({ desk }: { desk: Desk }) {
  const { snapshot } = desk.detail;
  if (!snapshot) return null;
  return <Card>
    <Txt kind="heading">Kết quả đã chốt</Txt>
    <Txt muted>{`${snapshot.turnout}/${snapshot.electorate} cử tri tham gia, hội đồng có ${snapshot.panel} người.`}</Txt>
    <List>{snapshot.candidates.map(result => <View key={result.id}>
      <Txt kind="strong">{`Hạng ${result.rank}: ${result.displayname}`}</Txt>
      <Facts items={[`${result.votes} phiếu cộng đồng`, result.invalidVotes > 0 && `${result.invalidVotes} phiếu không hợp lệ`, `Hội đồng: ${result.modPass} đạt, ${result.modFail} chưa đạt, ${result.modAbstain} không tham gia`]} />
      <Facts items={[`${result.approvalPercent}% đồng ý`, result.quorumMet ? 'Đủ số người đánh giá' : 'Thiếu người đánh giá', result.recommended ? 'Đạt ngưỡng đề xuất' : 'Chưa đạt ngưỡng đề xuất']} />
    </View>)}</List>
  </Card>;
}
