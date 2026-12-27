import { View } from 'react-native';
import { candidateStatus, decisionStatus, type ElectionCandidate } from '../../../../shared/elections';
import { Actions, Button, Card, Facts, Section, Txt } from '@/components/ui';
import { confirmAction } from '@/utils/confirm';
import { dateTime, passed, type Desk } from './desk';

export function Candidates({ desk }: { desk: Desk }) {
  const { candidates } = desk.detail;
  return <Section title={`Hồ sơ ứng viên (${candidates.length})`}>
    {!candidates.length && <Txt muted>Chưa có ai ứng cử.</Txt>}
    {candidates.map(candidate => <CandidateCard key={candidate.id} candidate={candidate} desk={desk} />)}
  </Section>;
}

function CandidateCard({ candidate, desk }: { candidate: ElectionCandidate; desk: Desk }) {
  const line = (label: string, text: string | null | undefined) => !!text && <View><Txt kind="small" muted>{label}</Txt><Txt>{text}</Txt></View>;
  return <Card>
    <View><Txt kind="heading">{candidate.displayname}</Txt><Facts items={[`@${candidate.username}`]} /></View>
    <Txt kind="strong">{candidateStatus[candidate.status]}</Txt>
    {line('Lý do ứng cử', candidate.motivation)}
    {line('Kinh nghiệm', candidate.experience)}
    {line('Thời gian tham gia', candidate.availability)}
    {line('Xử lý tình huống', candidate.scenarioAnswer)}
    {line('Kết quả kiểm tra hồ sơ', candidate.verificationReason)}
    {line('Giải trình bổ sung', candidate.supplement)}
    {candidate.decision !== 'pending' && <View><Txt kind="strong" accent={candidate.decision === 'appointed'}>{decisionStatus[candidate.decision]}</Txt>{!!candidate.publicReason && <Txt>{candidate.publicReason}</Txt>}</View>}
    {candidate.decision === 'appointed' && <Facts items={[`Thử việc đến ${dateTime(candidate.probationEndsAt)}`, `Nhiệm kỳ đến ${dateTime(candidate.termEndsAt)}`, candidate.endedAt ? `Đã kết thúc: ${candidate.endReason}` : !!candidate.confirmedAt && 'Đã qua thử việc']} />}
    {desk.admin && line('Ghi chú nội bộ', candidate.internalNote)}
    {desk.admin && line('Lý do khác với đề xuất', candidate.overrideReason)}
    <CandidateActions candidate={candidate} desk={desk} />
  </Card>;
}

function CandidateActions({ candidate, desk }: { candidate: ElectionCandidate; desk: Desk }) {
  const { detail, admin, disabled, edit } = desk;
  const { status } = detail, own = candidate.userId === desk.userId;
  const path = `/elections/${detail.id}/candidates/${candidate.id}`, name = `@${candidate.username}`;
  const review = () => {
    const old = detail.myReviews.find(item => item.candidateId === candidate.id);
    edit({ kind: 'review', title: `Đánh giá ${name}`, path: `${path}/review`, method: 'put', fields: { comment: old?.comment || '' }, extra: { verdict: old?.verdict || 'abstain', criteria: old?.criteria || { rules: false, fairness: false, evidence: false } } });
  };
  const verify = (eligible: boolean) => edit({ kind: 'verify', title: `Kiểm tra hồ sơ ${name}`, path: `${path}/verify`, method: 'post', fields: { reason: '' }, extra: { eligible } });
  const decide = (action: string) => edit({ kind: 'decision', title: `Quyết định ${name}`, path: `${path}/decision`, method: 'post', fields: { reason: '', internalNote: '', overrideReason: '' }, extra: { action } });
  const tenure = (action: string) => edit({ kind: 'tenure', title: `Nhiệm kỳ của ${name}`, path: `${path}/tenure`, method: 'post', fields: { reason: '' }, extra: { action } });
  return <Actions>
    {own && ['nominations', 'voting'].includes(status) && !['withdrawn', 'ineligible'].includes(candidate.status) &&
      <Button kind="danger" title="Rút hồ sơ" disabled={disabled} onPress={() => confirmAction('Rút hồ sơ ứng cử?', 'Rút hồ sơ', () => void desk.send(path, { action: 'withdraw' }, 'put'))} />}
    {own && candidate.decision === 'needs_info' && <Button kind="primary" title="Gửi giải trình bổ sung" disabled={disabled} onPress={() => edit({ kind: 'supplement', title: 'Bổ sung hồ sơ', path, method: 'put', fields: { supplement: '' }, extra: { action: 'supplement' } })} />}
    {detail.canReview && status === 'voting' && candidate.status === 'eligible' && !own && <Button title="Đánh giá hội đồng" disabled={disabled || passed(detail.votingClosesAt)} onPress={review} />}
    {admin && status === 'nominations' && ['submitted', 'eligible', 'ineligible'].includes(candidate.status) && <>
      <Button title="Xác nhận đủ điều kiện" disabled={disabled} onPress={() => verify(true)} /><Button title="Chưa đủ điều kiện" disabled={disabled} onPress={() => verify(false)} /></>}
    {admin && status === 'review' && ['eligible', 'ineligible'].includes(candidate.status) && ['pending', 'needs_info'].includes(candidate.decision) && <>
      <Button kind="primary" title="Bổ nhiệm" disabled={disabled || candidate.status !== 'eligible'} onPress={() => decide('appoint')} />
      <Button title="Yêu cầu bổ sung" disabled={disabled} onPress={() => decide('request_info')} /><Button title="Không bổ nhiệm" disabled={disabled} onPress={() => decide('reject')} /></>}
    {admin && status === 'completed' && candidate.decision === 'appointed' && !candidate.endedAt && <>
      <Button title="Xác nhận hết thử việc" disabled={disabled || !!candidate.confirmedAt || !passed(candidate.probationEndsAt) || passed(candidate.termEndsAt)} onPress={() => tenure('confirm')} />
      <Button kind="danger" title="Kết thúc nhiệm kỳ" disabled={disabled || passed(candidate.termEndsAt)} onPress={() => tenure('revoke')} /></>}
  </Actions>;
}
