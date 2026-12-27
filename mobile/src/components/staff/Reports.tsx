import { View } from 'react-native';
import { Actions, Button, Empty, Facts, List, Txt } from '@/components/ui';
import api from '@/services/api/client';
import { confirmAction } from '@/utils/confirm';
import type { StaffAction } from './useStaffAction';

export interface ReportedComment { reportId: number; reason: string; date: string; reporter: string; commentId: number; commentText: string; commentAuthor: string; commentAuthorUsername: string }

export function Reports({ reports, staff }: { reports: ReportedComment[]; staff: StaffAction }) {
  if (!reports.length) return <Empty icon="check" title="Không còn báo cáo chờ xử lý">Báo cáo mới từ độc giả sẽ hiện ở đây.</Empty>;
  const settle = (report: ReportedComment, action: 'dismiss' | 'delete', done: string) => void staff.act(() => api.post(`/mod/reports/${report.reportId}/action`, { action, commentId: report.commentId }), done);
  return <List>{reports.map(report => <View key={report.reportId} style={{ gap: 8 }}>
    <Facts items={[`${report.commentAuthor} (@${report.commentAuthorUsername}) viết`]} />
    <Txt>{report.commentText}</Txt>
    <View><Txt kind="small">{`Lý do: ${report.reason}`}</Txt><Facts items={[`${report.reporter} báo cáo`, report.date]} /></View>
    <Actions>
      <Button title="Giữ bình luận" label={`Giữ bình luận của ${report.commentAuthor}`} disabled={staff.busy} onPress={() => settle(report, 'dismiss', 'Đã giữ bình luận và đóng báo cáo.')} />
      <Button kind="danger" title="Xóa bình luận" label={`Xóa bình luận của ${report.commentAuthor}`} disabled={staff.busy} onPress={() => confirmAction('Xóa bình luận bị báo cáo?', 'Xóa', () => settle(report, 'delete', 'Đã xóa bình luận.'), 'Các trả lời bên dưới cũng bị xóa.')} />
    </Actions>
  </View>)}</List>;
}
