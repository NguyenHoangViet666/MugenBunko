import { useMemo } from 'react';
import { Link } from 'react-router';
import { authPath, paths } from '../../app/paths';
import { Icons } from '../../components/Icons';
import { PageError, PageLoading } from '../../components/LoadState';
import { useEvents } from '../../hooks/useEvents';
import { useRemote } from '../../hooks/useRemote';
import { useSession } from '../../state/session';
import type { HomeFeed } from '../../types';
import { Community } from './Community';
import { ContinueReading } from './ContinueReading';
import { Discover } from './Discover';
import { GenreShelves } from './GenreShelves';
import { HeroShelf } from './HeroShelf';
import { NewChapters } from './NewChapters';
import { Ranking } from './Ranking';
import '../../styles/home.css';

export default function Home() {
    const { data: feed, error, reload } = useRemote<HomeFeed>('/novels/home', { fallback: 'Không thể tải thư viện truyện.', cache: { name: 'novels', part: 'home' } });
    const novels = useMemo(() => new Map((feed?.novels || []).map(novel => [novel.id, novel])), [feed]);
    if (error && !feed) return <PageError message={error} onRetry={() => void reload(true)} />;
    if (!feed) return <PageLoading />;
    const featured = feed.featured.flatMap(id => novels.get(id) || []);

    return <div className="page-view home-page">
        <h1 className="sr-only">MugenBunko, thư viện light novel</h1>
        <CurrentEvent />
        {featured.length > 0 && <HeroShelf novels={featured} />}
        {!feed.novels.length && <div className="empty-page"><h2>Thư viện chưa có truyện nào</h2><p>Truyện sẽ xuất hiện ở đây khi chương đầu tiên được duyệt.</p></div>}
        <ContinueReading />
        {feed.novels.length > 0 && <>
            <div className="home-columns"><NewChapters chapters={feed.recent} novels={novels} /><Ranking rankings={feed.rankings} novels={novels} /></div>
            <Discover feed={feed} novels={novels} />
            <GenreShelves feed={feed} />
        </>}
        <Community />
        <WriteInvite />
    </div>;
}

function CurrentEvent() {
    const { events } = useEvents();
    const event = events?.find(item => item.status === 'active');
    return event ? <Link className="home-event" to={paths.event(event.id)}><Icons.Bell size={16} /><strong>{event.title}</strong><span>{event.description}</span></Link> : null;
}

function WriteInvite() {
    const { user, hasRole } = useSession();
    const author = hasRole('author', 'moderator', 'admin');
    return <section className="write-invite" aria-labelledby="home-write">
        <div><h2 id="home-write">Bạn cũng có truyện muốn kể?</h2><p>Viết ngay trên web, bản nháp tự lưu, hẹn giờ đăng từng chương. Bản quyền vẫn là của bạn.</p></div>
        <Link className="primary-btn" to={!user ? authPath('login', paths.studio) : author ? paths.studio : paths.profile}>{author ? 'Mở Studio' : 'Đăng ký làm tác giả'}</Link>
    </section>;
}
