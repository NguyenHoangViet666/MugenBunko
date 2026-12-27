import { useState } from 'react';
import { Link } from 'react-router';
import type { ApiPage } from '../../api/client';
import { paths } from '../../app/paths';
import { PageError, PageLoading } from '../../components/LoadState';
import { useRemote } from '../../hooks/useRemote';
import type { ForumPost } from '../../types';
import { timeAgo } from '../../utils/timeAgo';
import { categoryName } from '../forum/categories';
import { excerpt } from '../forum/postContent';

const PAGE_SIZE = 20;

export function ProfilePosts({ username, own }: { username: string; own: boolean }) {
    const [page, setPage] = useState(1);
    const query = new URLSearchParams({ author: username, page: String(page), limit: String(PAGE_SIZE), comments: 'none' });
    const { data, error, reload } = useRemote<ApiPage<ForumPost>>(`/forum/posts?${query}`, { paged: true, fallback: 'Không thể tải bài viết. Hãy thử lại.' });
    if (error) return <PageError message={error} onRetry={() => void reload(true)} />;
    if (!data) return <PageLoading />;
    if (!data.total) return <div className="empty-page">
        <h2>Chưa có bài viết nào</h2>
        {own && <><p>Viết bài đầu tiên để tìm người cùng gu.</p><Link className="primary-btn" to={paths.forum}>Mở diễn đàn</Link></>}
    </div>;
    const pages = Math.ceil(data.total / PAGE_SIZE);
    return <>
        <ul className="profile-posts">{data.items.map(post => <li key={post.id} className="public-profile-post-card">
            <h3><Link to={paths.forumPost(post.id)}>{post.title}</Link></h3>
            <p>{excerpt(post.content)}</p>
            <small className="muted">{categoryName(post.category)}, {timeAgo(post.created_at)}, {post.likes_count || 0} thích, {post.comments_count || 0} bình luận</small>
        </li>)}</ul>
        {pages > 1 && <nav className="page-steps" aria-label="Trang bài viết cá nhân">
            <button type="button" className="outline-btn small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trang trước</button>
            <span>{page} / {pages}</span>
            <button type="button" className="outline-btn small" disabled={page >= pages} onClick={() => setPage(page + 1)}>Trang sau</button>
        </nav>}
    </>;
}
