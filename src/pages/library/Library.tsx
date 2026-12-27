import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { paths } from '../../app/paths';
import CollectionShelves from './CollectionShelves';
import { Icons } from '../../components/Icons';
import { PageError, PageLoading, SyncIndicator } from '../../components/LoadState';
import { NovelShelfCard } from '../../components/NovelShelfCard';
import { useNovelList } from '../../hooks/useNovel';
import { useReading } from '../../state/reading';
import { useSession } from '../../state/session';
import { authorName } from '../../utils/novelSummary';
import { getReadingProgress, getShelfStatus } from '../../utils/readingProgress';

type ShelfFilter = 'all' | 'reading' | 'completed' | 'caught-up' | 'unread';
const tabs: Array<{ id: ShelfFilter; name: string }> = [
    { id: 'all', name: 'Tất cả' }, { id: 'reading', name: 'Đang đọc' }, { id: 'unread', name: 'Chưa đọc' },
    { id: 'caught-up', name: 'Đã đọc kịp' }, { id: 'completed', name: 'Đã đọc xong' },
];

export default function Library() {
    const { user } = useSession();
    const { sync, toggleBookmark, startReading } = useReading();
    const { novels, loading, error, reload } = useNovelList({ scope: 'library' });
    const [filter, setFilter] = useState<ShelfFilter>('all');
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState('recent');
    const items = useMemo(() => (user?.bookmarks || []).flatMap(id => {
        const novel = novels.find(item => item.id === id);
        if (!novel) return [];
        const progress = getReadingProgress(user!.username, novel);
        return [{ novel, progress, status: getShelfStatus(novel, progress) }];
        // Tiến độ nằm trong localStorage, revision báo khi nó vừa đổi.
    }), [user, novels, sync.revision]); // eslint-disable-line react-hooks/exhaustive-deps

    if (!user) return null;
    const query = search.trim().toLocaleLowerCase('vi');
    const filtered = items
        .filter(item => (filter === 'all' || item.status === filter) && `${item.novel.title} ${authorName(item.novel)}`.toLocaleLowerCase('vi').includes(query))
        .sort((a, b) => sort === 'title' ? a.novel.title.localeCompare(b.novel.title, 'vi') : (b.progress?.updatedAt || 0) - (a.progress?.updatedAt || 0));

    const shelf = () => {
        if (loading && !novels.length) return <PageLoading />;
        if (error && !novels.length) return <PageError message={error} onRetry={() => void reload(true)} />;
        if (!items.length) return <div className="collection-empty"><Icons.Book size={36} /><h3>Tủ sách đang trống</h3>
            <p>Bấm “Lưu” ở một truyện để cất nó vào đây.</p><Link className="primary-btn" to={paths.explore()}>Tìm truyện để đọc</Link></div>;
        if (!filtered.length) return <div className="collection-empty"><p>Không có truyện nào khớp với bộ lọc này.</p>
            <button className="outline-btn" onClick={() => { setSearch(''); setFilter('all'); }}>Xóa bộ lọc</button></div>;
        return <div className="shelf-card-grid">{filtered.map(({ novel, progress }) => <NovelShelfCard key={novel.id} novel={novel} progress={progress}
            onRead={() => startReading(novel.id, progress?.chapterIndex || 0)} onRemove={() => void toggleBookmark(novel.id)} />)}</div>;
    };

    return <div className="page-view personal-library">
        <header className="library-hero"><h1>Tủ sách cá nhân</h1><SyncIndicator status={sync.status} onRetry={() => void sync.refresh()} /></header>
        <section aria-label="Truyện đã lưu">
            <div className="section-heading-row"><h2>Truyện đã lưu</h2><Link className="outline-btn small" to={paths.explore()}>Tìm thêm truyện</Link></div>
            {items.length > 0 && <div className="library-controls">
                <div className="library-status-tabs" role="group" aria-label="Trạng thái đọc">{tabs.map(tab => <button key={tab.id}
                    className={`shelf-filter-chip ${filter === tab.id ? 'active' : ''}`} aria-pressed={filter === tab.id} onClick={() => setFilter(tab.id)}>
                    {tab.name}<span>{tab.id === 'all' ? items.length : items.filter(item => item.status === tab.id).length}</span></button>)}</div>
                <div className="library-search-sort">
                    <label className="search-field"><Icons.Search size={15} /><input aria-label="Tìm trong tủ sách" value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm tên truyện, tác giả…" /></label>
                    <select aria-label="Sắp xếp tủ sách" value={sort} onChange={event => setSort(event.target.value)}><option value="recent">Đọc gần đây</option><option value="title">Tên truyện</option></select>
                </div>
            </div>}
            {shelf()}
        </section>
        <CollectionShelves key={user.id} currentUser={user} novels={novels} />
    </div>;
}
