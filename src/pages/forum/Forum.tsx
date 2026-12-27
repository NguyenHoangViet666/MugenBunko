import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import type { ApiPage } from '../../api/client';
import { paths } from '../../app/paths';
import { Icons } from '../../components/Icons';
import { PageError, PageLoading } from '../../components/LoadState';
import { useDebounced } from '../../hooks/useDebounced';
import { useRemote } from '../../hooks/useRemote';
import { useSession } from '../../state/session';
import type { ForumPost } from '../../types';
import { channels } from '../../../shared/forum';
import { Composer } from './Composer';
import { ForumAside } from './ForumAside';
import type { ForumStats } from './ForumAside';
import { PostCard } from './PostCard';
import { PostDetail } from './PostDetail';
import { useSavedPosts, usePostActions } from './usePostActions';
import '../../styles/forum.css';

const PAGE_SIZE = 20;
const sorts = [['newest', 'Mới nhất'], ['hot', 'Đang sôi nổi'], ['pinned', 'Đáng chú ý'], ['media', 'Có ảnh']];

export default function Forum() {
    const [params] = useSearchParams();
    const postId = Number(params.get('post'));
    const savedPosts = useSavedPosts();
    return <div className="page-view forum-page">
        {Number.isSafeInteger(postId) && postId > 0 ? <PostDetail key={postId} id={postId} savedPosts={savedPosts} /> : <Feed savedPosts={savedPosts} />}
    </div>;
}

function Feed({ savedPosts }: { savedPosts: ReturnType<typeof useSavedPosts> }) {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const { user } = useSession();
    const { saved, toggle } = savedPosts;
    const channel = params.get('channel') || 'all';
    const sort = sorts.some(([id]) => id === params.get('sort')) ? params.get('sort')! : 'newest';
    const page = Math.max(1, Number.parseInt(params.get('page') || '1', 10) || 1);
    const [search, setSearch] = useState(params.get('q') || '');
    const keyword = params.get('q') || '';
    useEffect(() => setSearch(keyword), [keyword]);

    const change = (next: Record<string, string>, replace = false) => setParams(current => {
        const updated = new URLSearchParams(current);
        for (const [name, value] of Object.entries({ page: '', ...next })) if (value) updated.set(name, value); else updated.delete(name);
        return updated;
    }, { replace });
    const typed = useDebounced(search.trim());
    useEffect(() => { if (typed !== keyword && typed === search.trim()) change({ q: typed }, true); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [typed]);

    const query = new URLSearchParams({ comments: 'none', limit: String(PAGE_SIZE), page: String(page), sort, q: keyword, category: channel === 'saved' ? 'all' : channel });
    if (channel === 'saved') query.set('ids', saved.join(','));
    const posts = useRemote<ApiPage<ForumPost>>(`/forum/posts?${query}`, { paged: true, fallback: 'Không thể tải bài thảo luận.' });
    const stats = useRemote<ForumStats>('/forum/stats');
    const { reload } = posts;
    const reloadStats = stats.reload;
    useEffect(() => { void reload(true); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user?.id]);

    const actions = usePostActions({
        onChange: changed => { if (posts.data) posts.setData({ ...posts.data, items: posts.data.items.map(post => post.id === changed.id ? { ...post, ...changed } : post) }); },
        onDeleted: () => { void reload(true); void reloadStats(true); },
    });
    const pages = Math.max(1, Math.ceil((posts.data?.total || 0) / PAGE_SIZE));
    const goToPage = (next: number) => { change({ page: next > 1 ? String(next) : '' }); window.scrollTo({ top: 0, behavior: 'instant' }); };
    const count = (id: string) => id === 'all' ? stats.data?.totalPosts : id === 'saved' ? saved.length : stats.data?.categories[id] || 0;
    const filtered = channel !== 'all' || Boolean(keyword) || sort === 'media';

    return <>
        <header className="forum-header">
            <h1>Diễn đàn</h1>
            <p className="muted">{stats.data ? `${stats.data.totalPosts.toLocaleString('vi-VN')} bài viết, ${stats.data.totalComments.toLocaleString('vi-VN')} bình luận` : 'Bàn về truyện, hỏi truyện, khoe tủ sách.'}</p>
        </header>
        <div className="forum-layout">
            <div className="forum-main">
                <Composer onPosted={id => void navigate(paths.forumPost(id))} />
                <nav className="forum-channels" aria-label="Chuyên mục">
                    {[{ id: 'all', name: 'Tất cả' }, ...channels, { id: 'saved', name: 'Đã lưu' }].map(item => <button type="button" key={item.id} aria-current={channel === item.id ? 'page' : undefined}
                        onClick={() => change({ channel: item.id === 'all' ? '' : item.id })}>{item.name}{count(item.id) !== undefined && <small>{count(item.id)?.toLocaleString('vi-VN')}</small>}</button>)}
                </nav>
                <div className="forum-toolbar">
                    <label className="search-field"><Icons.Search size={15} /><input type="search" aria-label="Tìm trong diễn đàn" placeholder="Tìm bài viết, hashtag, người viết" maxLength={160} value={search} onChange={event => setSearch(event.target.value)} /></label>
                    <select aria-label="Sắp xếp bài viết" value={sort} onChange={event => change({ sort: event.target.value === 'newest' ? '' : event.target.value })}>
                        {sorts.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    </select>
                </div>
                {posts.error ? <PageError message={posts.error} onRetry={() => { void reload(true); void reloadStats(true); }} />
                    : !posts.data ? <PageLoading />
                    : !posts.data.items.length ? <div className="empty-page forum-empty">
                        <h2>{channel === 'saved' && !keyword ? 'Bạn chưa lưu bài nào' : 'Không có bài nào khớp'}</h2>
                        {filtered ? <button type="button" className="outline-btn" onClick={() => setParams({})}>Xem tất cả bài viết</button> : <p>Viết bài đầu tiên đi.</p>}
                    </div>
                    : <>
                        {filtered && <p className="muted" role="status">{posts.data.total.toLocaleString('vi-VN')} bài {keyword && `khớp với “${keyword}”`}</p>}
                        <div className="forum-feed">{posts.data.items.map(post => <PostCard key={post.id} post={post} actions={actions} saved={saved.includes(post.id)} onToggleSaved={toggle} />)}</div>
                        {pages > 1 && <nav className="page-steps forum-feed-pagination" aria-label="Phân trang thảo luận">
                            <button type="button" className="outline-btn" disabled={page <= 1} onClick={() => goToPage(page - 1)}>Trang trước</button>
                            <span>Trang {Math.min(page, pages)} / {pages}</span>
                            <button type="button" className="outline-btn" disabled={page >= pages} onClick={() => goToPage(page + 1)}>Trang sau</button>
                        </nav>}
                    </>}
            </div>
            <ForumAside creators={stats.data?.creators || []} />
        </div>
    </>;
}
