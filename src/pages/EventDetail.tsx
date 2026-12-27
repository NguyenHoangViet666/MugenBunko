import DOMPurify from 'dompurify';
import { Link, useParams } from 'react-router';
import { usePageTitle } from '../app/pageTitle';
import { paths } from '../app/paths';
import { PageError, PageLoading } from '../components/LoadState';
import { useEvents } from '../hooks/useEvents';
import '../styles/event.css';

export default function EventDetail() {
    const { eventId } = useParams();
    const { events, error, reload } = useEvents();
    const event = events?.find(item => item.id === Number(eventId));
    usePageTitle(event?.title);
    if (error && !events) return <PageError message={error} onRetry={() => void reload(true)} />;
    if (!events) return <PageLoading reader />;
    if (!event) return <div className="empty-page"><h1>Không tìm thấy sự kiện</h1><p>Sự kiện có thể đã kết thúc hoặc bị gỡ.</p><Link className="primary-btn" to={paths.home}>Về trang chủ</Link></div>;
    return <article className="event-page">
        <header><h1>{event.title}</h1>
            <p className="event-meta">Đăng ngày {event.date}{event.status === 'draft' && <span className="event-draft">Bản nháp, chỉ quản trị viên thấy</span>}</p></header>
        {event.description && <p className="event-lead">{event.description}</p>}
        {event.content && <div className="event-content" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(event.content) }} />}
    </article>;
}
