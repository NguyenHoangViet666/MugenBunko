import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api, errorMessage } from '../../api/client';
import { usePageTitle } from '../../app/pageTitle';
import { paths } from '../../app/paths';
import { Avatar } from '../../components/Avatar';
import BunkoCover from '../../components/BunkoCover';
import { Icons } from '../../components/Icons';
import { PageError, PageLoading } from '../../components/LoadState';
import { ReasonDialog } from '../../components/ReasonDialog';
import { useNovel } from '../../hooks/useNovel';
import { useRemote } from '../../hooks/useRemote';
import { useFeedback } from '../../state/feedback';
import { useReading } from '../../state/reading';
import { useSession } from '../../state/session';
import { useSocial } from '../../state/social';
import type { Announcement, Novel, Review } from '../../types';
import { authorName, averageStars, publishedChapters } from '../../utils/novelSummary';
import { getReadingProgress } from '../../utils/readingProgress';
import { clearCache } from '../../utils/sessionCache';
import { ChapterList } from './ChapterList';
import { Comments } from './Comments';
import { Reviews } from './Reviews';
import '../../styles/novel.css';

export default function NovelDetail() {
    const id = Number(useParams().novelId);
    const { novel, error, missing, reload } = useNovel(id);
    usePageTitle(novel?.title);
    if (novel) return <NovelPage key={novel.id} novel={novel} reload={reload} />;
    if (missing) return <MissingNovel id={id} />;
    if (error) return <PageError message={error} onRetry={() => void reload(true)} />;
    return <PageLoading />;
}

const statusNames: Partial<Record<Novel['status'], string>> = { completed: 'Hoàn thành', paused: 'Tạm ngưng', suspended: 'Bị khóa', draft: 'Bản nháp' };

function NovelPage({ novel, reload }: { novel: Novel; reload: (fresh?: boolean) => Promise<void> }) {
    const { user } = useSession();
    const { sync } = useReading();
    const reviews = useRemote<Review[]>(`/reviews/${novel.id}`);
    const chapters = useMemo(() => publishedChapters(novel), [novel]);
    // revision đổi mỗi khi tiến độ đọc được lưu hoặc đồng bộ xong.
    const progress = useMemo(() => getReadingProgress(user?.username, novel), [novel, user?.username, sync.revision]);
    const completed = user ? progress?.completedChapterIds.length || 0 : 0;

    return <div className="page-view novel-page">
        <NovelHero novel={novel} stars={averageStars(novel, reviews.data || undefined)} words={chapters.reduce((sum, chapter) => sum + (chapter.word_count || 0), 0)}
            chapterCount={chapters.length} resumeIndex={progress?.chapterIndex ?? null} />
        <div className="novel-detail-body">
            <div className="main-column">
                <ChapterList novel={novel} chapters={chapters} progress={progress} />
                <Announcements novelId={novel.id} />
                <Reviews novel={novel} reviews={reviews.data} completedChapters={completed} nextChapterIndex={Math.min(completed, Math.max(0, chapters.length - 1))}
                    onPosted={() => { void reviews.reload(true); void reload(true); }} />
                <Comments novel={novel} />
            </div>
            <aside className="sidebar-column">
                <AuthorCard novel={novel} />
                <RelatedNovels novel={novel} />
            </aside>
        </div>
    </div>;
}

function NovelHero({ novel, stars, words, chapterCount, resumeIndex }: { novel: Novel; stars: string; words: number; chapterCount: number; resumeIndex: number | null }) {
    const { user, hasRole } = useSession();
    const { toggleBookmark, startReading } = useReading();
    const { openProfile } = useSocial();
    const { showToast } = useFeedback();
    const [expanded, setExpanded] = useState(false);
    const [removing, setRemoving] = useState(false);
    const saved = Boolean(user?.bookmarks.includes(novel.id));
    const summary = novel.summary || 'Tác giả chưa viết phần giới thiệu.';
    const share = async () => {
        try { await navigator.clipboard.writeText(window.location.origin + paths.novel(novel.id)); showToast('Đã sao chép liên kết truyện.'); }
        catch { showToast('Trình duyệt không cho sao chép. Hãy sao chép địa chỉ trên thanh trình duyệt.'); }
    };
    return <section className="novel-detail-card" aria-labelledby="novel-title">
        <div className="detail-cover-wrapper"><BunkoCover novel={novel} alt="" className="detail-cover" loading="eager" /></div>
        <div className="detail-info">
            <div className="detail-badges">
                <span className="detail-status">{statusNames[novel.status] || 'Đang tiến hành'}</span>
                <span>{novel.type === 'oneshot' ? 'Oneshot' : 'Series'}</span>
            </div>
            <h1 id="novel-title" className="detail-title">{novel.title}</h1>
            <p className="detail-author">Tác giả <button type="button" className="text-link-btn" onClick={() => openProfile(novel.authorId)}>{authorName(novel)}</button></p>
            <dl className="detail-stats">
                <div><dt>Lượt đọc</dt><dd>{Number(novel.reads).toLocaleString('vi')}</dd></div>
                <div><dt>Đánh giá</dt><dd>{stars === 'N/A' ? 'Chưa có' : <><Icons.Star size={14} filled /> {stars}</>}</dd></div>
                <div><dt>Lưu</dt><dd>{(novel.bookmarksCount || 0).toLocaleString('vi')}</dd></div>
                <div><dt>Số từ</dt><dd>{words.toLocaleString('vi')}</dd></div>
            </dl>
            <p className={`detail-summary ${expanded ? 'expanded' : ''}`}>{summary}</p>
            {summary.length > 240 && <button type="button" className="text-link-btn" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>{expanded ? 'Thu gọn' : 'Đọc thêm'}</button>}
            <div className="detail-tags-row">{(novel.tags || []).map(tag => <Link key={tag} className="tag-badge" to={paths.explore({ genre: tag })}>{tag}</Link>)}</div>
            <div className="detail-actions">
                {resumeIndex !== null
                    ? <button type="button" className="primary-btn" onClick={() => startReading(novel.id, resumeIndex)}><Icons.Play size={14} /> Đọc tiếp chương {resumeIndex + 1}</button>
                    : <button type="button" className="primary-btn" disabled={!chapterCount} onClick={() => startReading(novel.id, 0)}><Icons.Book size={16} /> Đọc từ đầu</button>}
                {resumeIndex !== null && <button type="button" className="outline-btn" onClick={() => startReading(novel.id, 0)}><Icons.Book size={16} /> Đọc từ đầu</button>}
                <button type="button" className="outline-btn" aria-pressed={saved} onClick={() => void toggleBookmark(novel.id)}><Icons.Bookmark size={16} filled={saved} /> {saved ? 'Đã lưu' : 'Lưu vào tủ sách'}</button>
                <button type="button" className="outline-btn" onClick={() => void share()}><Icons.Share size={15} /> Chia sẻ</button>
                {hasRole('admin') && <button type="button" className="outline-btn danger" onClick={() => setRemoving(true)}><Icons.Trash size={15} /> Gỡ bỏ</button>}
            </div>
        </div>
        {removing && <RemoveNovelDialog novel={novel} onClose={() => setRemoving(false)} />}
    </section>;
}

function RemoveNovelDialog({ novel, onClose }: { novel: Novel; onClose: () => void }) {
    const navigate = useNavigate();
    const { showToast } = useFeedback();
    const remove = async (reason: string) => {
        try {
            await api(`/novels/${novel.id}`, { method: 'DELETE', body: { reason: reason || 'Không tuân thủ nguyên tắc cộng đồng.' }, fallback: 'Có lỗi xảy ra khi gỡ tác phẩm.' });
            clearCache('novels');
            showToast('Đã gỡ tác phẩm.');
            void navigate(paths.home);
            return true;
        } catch (error) { showToast(errorMessage(error)); return false; }
    };
    return <ReasonDialog title="Gỡ bỏ tác phẩm" fieldLabel="Lý do gỡ (gửi cho tác giả)" placeholder="Không tuân thủ nguyên tắc cộng đồng." submitLabel="Gỡ tác phẩm" danger onSubmit={remove} onClose={onClose}>
        <p>Gỡ <strong>{novel.title}</strong> của <strong>{authorName(novel)}</strong>. Mọi chương và bình luận sẽ bị xóa, không thể khôi phục.</p>
    </ReasonDialog>;
}

function Announcements({ novelId }: { novelId: number }) {
    const { data } = useRemote<Announcement[]>(`/announcements?novelId=${novelId}`);
    if (!data?.length) return null;
    return <section className="content-box" aria-labelledby="announcements-title">
        <div className="content-box-heading"><h3 id="announcements-title">Thông báo của tác giả</h3></div>
        <ul className="announcement-list">{data.map(item => <li key={item.id}><time>{item.date}</time><p>{item.text}</p></li>)}</ul>
    </section>;
}

function AuthorCard({ novel }: { novel: Novel }) {
    const { user, updateUser } = useSession();
    const { openProfile } = useSocial();
    const { showToast } = useFeedback();
    const username = novel.authorId;
    const following = Boolean(username && user?.followedAuthors?.includes(username));
    const toggleFollow = async () => {
        if (!user || !username) return;
        try {
            const { followedAuthors } = await api<{ followedAuthors: string[] }>('/auth/follow-author', { method: 'POST', body: { authorUsername: username } });
            updateUser({ ...user, followedAuthors });
            showToast(followedAuthors.includes(username) ? `Đang theo dõi ${authorName(novel)}.` : `Đã bỏ theo dõi ${authorName(novel)}.`);
        } catch (error) { showToast(errorMessage(error)); }
    };
    return <section className="content-box author-card" aria-label="Tác giả">
        <button type="button" className="discussion-author" onClick={() => openProfile(username)}>
            <Avatar seed={novel.authorAvatarSeed} name={authorName(novel)} size={44} />
            <span><strong>{authorName(novel)}</strong><small className="muted">Tác giả</small></span>
        </button>
        <p>{novel.authorBio || 'Tác giả chưa viết phần giới thiệu.'}</p>
        {user && username && user.username !== username && <button type="button" className="outline-btn small" aria-pressed={following} onClick={() => void toggleFollow()}>
            {following ? <Icons.CheckCircle size={14} /> : <Icons.Plus size={14} />} {following ? 'Đang theo dõi' : 'Theo dõi tác giả'}
        </button>}
    </section>;
}

function RelatedNovels({ novel }: { novel: Novel }) {
    const genre = novel.genre?.split(',')[0]?.trim();
    const { data } = useRemote<{ novels: Novel[] }>(genre ? `/novels/catalog?limit=5&genre=${encodeURIComponent(genre)}` : null);
    const related = (data?.novels || []).filter(item => item.id !== novel.id).slice(0, 4);
    if (!related.length) return null;
    return <section className="content-box" aria-labelledby="related-title">
        <div className="content-box-heading"><h3 id="related-title">Cùng thể loại {genre}</h3></div>
        <ul className="related-list">{related.map(item => <li key={item.id}><Link to={paths.novel(item.id)}>
            <BunkoCover novel={item} alt="" className="related-cover" loading="lazy" />
            <span><strong>{item.title}</strong><small className="muted">{authorName(item)}</small></span>
        </Link></li>)}</ul>
    </section>;
}

function MissingNovel({ id }: { id: number }) {
    const { data, loading } = useRemote<{ title: string; reason: string; deletedAt?: string }>(`/novels/deleted/${id}`);
    usePageTitle(data ? 'Tác phẩm đã bị gỡ' : 'Không tìm thấy tác phẩm');
    if (loading) return <PageLoading />;
    return <section className="empty-page">
        {data ? <Icons.AlertCircle size={40} /> : <Icons.Search size={40} />}
        <h1>{data ? 'Tác phẩm đã bị gỡ' : 'Không tìm thấy tác phẩm'}</h1>
        {data ? <><p><strong>{data.title}</strong></p><p>{data.reason}</p>{data.deletedAt && <small className="muted">Gỡ ngày {data.deletedAt}</small>}</>
            : <p>Đường dẫn có thể bị sai, hoặc tác giả chưa đăng chương nào.</p>}
        <Link className="primary-btn" to={paths.explore()}>Khám phá truyện khác</Link>
    </section>;
}
