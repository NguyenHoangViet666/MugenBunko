import { View } from 'react-native';
import { electionStatus, ruleLabels } from '../../../../shared/elections';
import { Actions, Button, Card, Facts, Txt } from '@/components/ui';
import { confirmAction } from '@/utils/confirm';
import { dateTime, passed, type Desk } from './desk';

export function Overview({ desk, onEdit }: { desk: Desk; onEdit: () => void }) {
  const { detail, admin } = desk;
  return <Card>
    <Txt kind="title">{detail.title}</Txt>
    <Txt kind="strong">{electionStatus[detail.status]}</Txt>
    <Txt>{detail.description}</Txt>
    <View><Txt kind="small">{`Hạn ứng cử: ${dateTime(detail.nominationClosesAt)}`}</Txt><Txt kind="small">{`Hạn bỏ phiếu: ${dateTime(detail.votingClosesAt)}`}</Txt></View>
    <Facts items={[...Object.entries(ruleLabels).map(([key, label]) => `${label}: ${detail.rules[key as keyof typeof ruleLabels]}`), `Email đã xác thực: ${detail.rules.requireVerifiedEmail ? 'bắt buộc' : 'không bắt buộc'}`]} />
    <Txt kind="small">{`Tình huống: ${detail.rules.scenario}`}</Txt>
    <Txt kind="small" muted>Danh sách cử tri và hội đồng chốt khi mở phiếu. Được đổi phiếu trước hạn. Kết quả công khai khi xét tuyển xong.</Txt>
    {admin && <Transitions desk={desk} onEdit={onEdit} />}
  </Card>;
}

function Transitions({ desk, onEdit }: { desk: Desk; onEdit: () => void }) {
  const { detail, disabled } = desk;
  const path = `/elections/${detail.id}/transition`;
  const move = (action: string, question: string, verb: string) => () => confirmAction(question, verb, () => void desk.send(path, { action }));
  return <Actions>
    {detail.status === 'draft' && <><Button title="Sửa thể lệ" disabled={disabled} onPress={onEdit} /><Button kind="primary" title="Mở ứng cử" disabled={disabled} onPress={move('open', 'Mở nhận ứng cử?', 'Mở ứng cử')} /></>}
    {detail.status === 'nominations' && <Button kind="primary" title="Mở hai vòng bỏ phiếu" disabled={disabled || !passed(detail.nominationClosesAt)} onPress={move('vote', 'Đóng ứng cử và mở bỏ phiếu?', 'Mở bỏ phiếu')} />}
    {detail.status === 'voting' && <Button kind="primary" title="Chốt và đối soát" disabled={disabled || !passed(detail.votingClosesAt)} onPress={move('close', 'Chốt phiếu và đối soát?', 'Chốt phiếu')} />}
    {detail.status === 'review' && <Button kind="primary" title="Công bố kết quả" disabled={disabled} onPress={move('publish', 'Công bố kết quả cho mọi người?', 'Công bố')} />}
    {!['completed', 'cancelled'].includes(detail.status) && <Button kind="danger" title="Hủy kỳ" disabled={disabled} onPress={() => desk.edit({ kind: 'cancel', title: 'Hủy kỳ bầu chọn', path, method: 'post', fields: { reason: '' }, extra: { action: 'cancel' } })} />}
  </Actions>;
}
