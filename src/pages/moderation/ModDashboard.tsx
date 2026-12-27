import { useState } from 'react';
import { paths } from '../../app/paths';
import { Icons } from '../../components/Icons';
import { useSession } from '../../state/session';
import { EmbeddedElections } from '../elections/Elections';
import { EmptyList, Metrics, SectionHeading } from '../staff/ListParts';
import { StaffShell, useStaffTab } from '../staff/StaffShell';
import type { StaffTab } from '../staff/StaffShell';
import { useStaff } from '../staff/useStaff';
import type { Staff } from '../staff/useStaff';
import type { ChapterItem } from './ChapterReview';
import { PendingChapters, PublishedChapters } from './Chapters';
import { Members } from './Members';
import { Reports } from './Reports';
import '../../styles/moderation.css';

export default function ModDashboard() {
    const { hasRole } = useSession();
    const staff = useStaff();
    const [active, openTab] = useStaffTab();
    const [preview, setPreview] = useState<ChapterItem | null>(null);
    const review = (item: ChapterItem) => { setPreview(item); openTab('pending'); };
    const tabs: StaffTab[] = [
        { id: 'overview', label: 'Tổng quan', icon: Icons.Activity, description: 'Những việc đang chờ bạn xem.', content: <Overview staff={staff} onOpen={openTab} onReview={review} /> },
        { id: 'pending', label: 'Chờ duyệt', icon: Icons.FileText, waiting: staff.pending.length, description: 'Đọc nội dung, duyệt xuất bản hoặc trả chương về bản nháp.', content: <PendingChapters staff={staff} preview={preview} onPreview={setPreview} /> },
        { id: 'reports', label: 'Báo cáo', icon: Icons.AlertCircle, waiting: staff.reports.length, description: 'Xử lý các bình luận bị độc giả báo cáo.', content: <Reports staff={staff} /> },
        { id: 'users', label: 'Tài khoản', icon: Icons.Users, description: 'Tra cứu thành viên và trạng thái tài khoản.', content: <Members staff={staff} /> },
        { id: 'published', label: 'Nội dung đã đăng', icon: Icons.Book, description: 'Tìm chương đã xuất bản và ẩn nội dung cần sửa.', content: <PublishedChapters staff={staff} /> },
        { id: 'elections', label: 'Hội đồng bầu chọn', icon: Icons.Users, description: 'Đánh giá ứng viên mod và theo dõi các kỳ tuyển.', content: active === 'elections' && <EmbeddedElections /> },
    ];
    return <StaffShell kind="mod" name="Kiểm duyệt" tabs={tabs} staff={staff} links={hasRole('admin') ? [{ to: paths.admin, label: 'Trang quản trị' }] : []} />;
}

function Overview({ staff, onOpen, onReview }: { staff: Staff; onOpen: (tab: string) => void; onReview: (item: ChapterItem) => void }) {
    const locked = staff.users.filter(member => member.status === 'suspended').length;
    return <>
        <Metrics ready={staff.ready} items={[['Chương chờ duyệt', staff.pending.length], ['Bình luận bị báo cáo', staff.reports.length], ['Tài khoản đã khóa', locked]]} />
        <SectionHeading title="Tiếp theo trong hàng đợi" note="Chương gửi trước được xếp trước.">
            {staff.pending.length > 4 && <button type="button" className="text-action" onClick={() => onOpen('pending')}>Xem tất cả</button>}</SectionHeading>
        <div className="admin-recent-list">{staff.pending.slice(0, 4).map(item => <button type="button" key={item.id} onClick={() => onReview(item)}>
            <span><strong>{item.title}</strong><small>{item.novelTitle}, {item.authorName || 'Ẩn danh'}</small></span><time className="admin-muted">{item.date}</time><Icons.ChevronRight size={16} /></button>)}</div>
        {staff.ready && !staff.pending.length && <EmptyList title="Không còn chương chờ duyệt" description="Chương mới gửi duyệt sẽ xuất hiện trong hàng đợi này." />}
        {staff.reports.length > 0 && <><SectionHeading title="Báo cáo mới nhất"><button type="button" className="text-action" onClick={() => onOpen('reports')}>Xử lý báo cáo</button></SectionHeading>
            <div className="admin-recent-list">{staff.reports.slice(0, 3).map(report => <button type="button" key={report.reportId} onClick={() => onOpen('reports')}>
                <span><strong>{report.commentText}</strong><small>@{report.commentAuthorUsername}, lý do: {report.reason}</small></span><Icons.ChevronRight size={16} /></button>)}</div></>}
    </>;
}
