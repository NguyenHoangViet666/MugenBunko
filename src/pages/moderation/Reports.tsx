import { api } from '../../api/client';
import { Icons } from '../../components/Icons';
import { useFeedback } from '../../state/feedback';
import { ListEnd, ListToolbar } from '../staff/ListParts';
import { useListView } from '../staff/useListView';
import type { ReportedComment, Staff } from '../staff/useStaff';

export function Reports({ staff }: { staff: Staff }) {
    const { confirm } = useFeedback();
    const view = useListView<ReportedComment>(staff.reports, item => `${item.commentText} ${item.commentAuthor} ${item.commentAuthorUsername} ${item.reason} ${item.reporter}`);
    const settle = (report: ReportedComment, action: 'keep' | 'delete') => api(`/mod/reports/${report.reportId}/action`, { method: 'POST', body: { action, commentId: report.commentId }, fallback: 'Không thể xử lý báo cáo.' });
    const keep = (report: ReportedComment) => staff.run('Đang đóng báo cáo', 'Đã giữ bình luận và đóng báo cáo.', () => settle(report, 'keep'));
    const remove = async (report: ReportedComment) => {
        if (await confirm('Xóa bình luận bị báo cáo? Các phản hồi bên dưới cũng bị xóa theo.')) await staff.run('Đang xóa bình luận', 'Đã xóa bình luận vi phạm.', () => settle(report, 'delete'));
    };
    return <>
        <ListToolbar view={view} label="báo cáo" placeholder="Tìm nội dung, người dùng hoặc lý do" />
        {view.total > 0 && <ol className="mod-report-list">{view.visible.map(report => <li key={report.reportId}>
            <div className="mod-report-heading"><div><strong>{report.commentAuthor}</strong> <span className="admin-muted">@{report.commentAuthorUsername}</span></div><time>{report.date}</time></div>
            <blockquote>{report.commentText}</blockquote>
            <dl className="mod-report-context"><div><dt>Lý do</dt><dd>{report.reason}</dd></div><div><dt>Người báo cáo</dt><dd>{report.reporter}</dd></div></dl>
            <div className="admin-row-actions">
                <button type="button" className="outline-btn small" disabled={staff.locked} aria-label={`Giữ bình luận báo cáo ${report.reportId}`} onClick={() => void keep(report)}>Giữ bình luận</button>
                <button type="button" className="outline-btn small mod-danger-button" disabled={staff.locked} aria-label={`Xóa bình luận báo cáo ${report.reportId}`} onClick={() => void remove(report)}><Icons.Trash size={15} /> Xóa bình luận</button>
            </div></li>)}</ol>}
        <ListEnd view={view} label="báo cáo" ready={staff.ready} empty={{ title: 'Không còn báo cáo chờ xử lý', description: 'Báo cáo mới từ độc giả sẽ xuất hiện tại đây.' }} />
    </>;
}
