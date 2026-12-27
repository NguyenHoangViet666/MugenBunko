import { View } from 'react-native';
import { Button, Card, Facts, List, Txt } from '@/components/ui';
import type { Desk } from './desk';

const verdicts = { pass: 'Đạt', fail: 'Chưa đạt', abstain: 'Không tham gia' };

export function Complaints({ desk }: { desk: Desk }) {
  const { detail, admin, disabled, edit } = desk;
  const open = ['nominations', 'voting', 'review'].includes(detail.status);
  if (!desk.userId || (!open && !detail.complaints.length)) return null;
  return <Card>
    <Txt kind="heading">{admin ? 'Khiếu nại cần đối soát' : 'Khiếu nại của tôi'}</Txt>
    <Txt kind="small" muted>Chỉ người gửi và quản trị viên đọc được khiếu nại.</Txt>
    {detail.complaints.length > 0 && <List>{detail.complaints.map(item => <View key={item.id} style={{ gap: 8 }}>
      <View><Txt>{item.message}</Txt><Facts items={[`Khiếu nại #${item.id}`, item.status === 'open' ? 'Chờ xử lý' : 'Đã xử lý']} /></View>
      {!!item.resolution && <Txt>{`Kết quả: ${item.resolution}`}</Txt>}
      {admin && item.status === 'open' && <Button title={`Xử lý khiếu nại #${item.id}`} disabled={disabled} onPress={() => edit({ kind: 'resolve', title: 'Xử lý khiếu nại', path: `/elections/${detail.id}/complaints/${item.id}/resolve`, method: 'post', fields: { resolution: '' } })} />}
    </View>)}</List>}
    {open && <Button title="Gửi khiếu nại" disabled={disabled} onPress={() => edit({ kind: 'complaint', title: 'Gửi khiếu nại', path: `/elections/${detail.id}/complaints`, method: 'post', fields: { message: '' } })} />}
  </Card>;
}

/** Phiếu đánh giá và nhật ký, chỉ quản trị viên thấy. */
export function AdminRecords({ desk }: { desk: Desk }) {
  const { detail } = desk;
  if (!desk.admin) return null;
  const nameOf = (id: number) => detail.candidates.find(candidate => candidate.id === id)?.displayname || 'ứng viên';
  return <>
    {detail.reviewDetail.length > 0 && <Card><Txt kind="heading">Đánh giá của hội đồng</Txt>
      <List>{detail.reviewDetail.map(review => <View key={`${review.candidateId}-${review.username}`}><Txt kind="strong">{`${verdicts[review.verdict]}: ${nameOf(review.candidateId)}`}</Txt><Txt>{review.comment}</Txt><Facts items={[`@${review.username}`]} /></View>)}</List></Card>}
    <Card><Txt kind="heading">Nhật ký</Txt><Txt kind="small" muted>150 thao tác gần nhất.</Txt>
      <List>{detail.audit.map(entry => <View key={entry.id}><Txt>{entry.action}</Txt><Facts items={[entry.username ? `@${entry.username}` : 'Hệ thống', new Date(entry.createdAt).toLocaleString('vi-VN')]} /></View>)}</List></Card>
  </>;
}
