import { Link } from 'react-router';
import { paths } from '../../app/paths';
import { Icons } from '../../components/Icons';
import { useEvents } from '../../hooks/useEvents';
import { EmbeddedElections } from '../elections/Elections';
import { Metrics, SectionHeading } from '../staff/ListParts';
import { StaffShell, useStaffTab } from '../staff/StaffShell';
import type { StaffTab } from '../staff/StaffShell';
import { useStaff } from '../staff/useStaff';
import { Accounts } from './Accounts';
import { Events } from './Events';
import { FeaturedNovel } from './FeaturedNovel';
import { GenresAndTags } from './GenresAndTags';
import { Novels } from './Novels';

export default function AdminDashboard() {
    const staff = useStaff();
    const events = useEvents();
    const [active, openTab] = useStaffTab();
    const requests = staff.users.filter(user => user.author_request === 'pending');
    const drafts = events.events?.filter(event => event.status === 'draft').length || 0;
    const tabs: StaffTab[] = [
        { id: 'overview', label: 'Tổng quan', icon: Icons.Activity, description: 'Những việc cần bạn quyết định.', content: <>
            <Metrics ready={staff.ready} items={[['Tài khoản', staff.users.length], ['Tác phẩm', staff.novels.length], ['Chương chờ duyệt', staff.pending.length], ['Báo cáo', staff.reports.length]]} />
            <SectionHeading title="Cần xử lý" />
            <div className="admin-work-list">
                <button type="button" onClick={() => openTab('users')}><span><strong>Yêu cầu trở thành tác giả</strong><small>Xét duyệt và cấp quyền cho thành viên.</small></span><span className="admin-work-count">{staff.ready ? requests.length : '—'}</span><Icons.ChevronRight size={18} /></button>
                <Link to={paths.moderation}><span><strong>Hàng đợi kiểm duyệt</strong><small>Chương mới và bình luận bị báo cáo.</small></span><span className="admin-work-count">{staff.ready ? staff.pending.length + staff.reports.length : '—'}</span><Icons.ChevronRight size={18} /></Link>
                <button type="button" onClick={() => openTab('events')}><span><strong>Sự kiện chưa phát hành</strong><small>Xem lại nội dung trước khi độc giả thấy.</small></span><span className="admin-work-count">{events.events ? drafts : '—'}</span><Icons.ChevronRight size={18} /></button>
            </div></> },
        { id: 'users', label: 'Tài khoản', icon: Icons.Users, waiting: requests.length, description: 'Tra cứu thành viên, cấp quyền và duyệt yêu cầu tác giả.', content: <Accounts staff={staff} /> },
        { id: 'novels', label: 'Tác phẩm', icon: Icons.Book, description: 'Mọi tác phẩm trong thư viện.', content: <Novels staff={staff} /> },
        { id: 'genres', label: 'Thể loại và thẻ', icon: Icons.List, description: 'Danh mục dùng trong bộ lọc Khám phá.', content: <GenresAndTags staff={staff} /> },
        { id: 'events', label: 'Sự kiện', icon: Icons.Bell, description: 'Soạn và phát thông báo trên trang chủ.', content: <Events staff={staff} events={events.events || []} reload={events.reload} /> },
        { id: 'homepage', label: 'Trang chủ', icon: Icons.Star, description: 'Chọn truyện đứng đầu kệ đề cử.', content: <FeaturedNovel staff={staff} /> },
        { id: 'elections', label: 'Bầu chọn mod', icon: Icons.Users, description: 'Quản lý kỳ tuyển, đối soát phiếu và bổ nhiệm.', content: active === 'elections' && <EmbeddedElections /> },
    ];
    return <StaffShell kind="admin" name="Quản trị" tabs={tabs} staff={staff} links={[{ to: paths.moderation, label: 'Trang kiểm duyệt' }, { to: paths.manageRules, label: 'Quy định cộng đồng' }]} />;
}
