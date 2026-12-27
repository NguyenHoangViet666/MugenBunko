import { Link, useNavigate } from 'react-router';
import { usePageTitle } from '../../app/pageTitle';
import { paths } from '../../app/paths';
import { Icons } from '../../components/Icons';
import { PageError, PageLoading } from '../../components/LoadState';
import { useRemote } from '../../hooks/useRemote';
import type { ForumPost } from '../../types';
import { Discussion } from './Discussion';
import { PostCard } from './PostCard';
import type { useSavedPosts } from './usePostActions';
import { usePostActions } from './usePostActions';

export function PostDetail({ id, savedPosts }: { id: number; savedPosts: ReturnType<typeof useSavedPosts> }) {
    const navigate = useNavigate();
    const { data: post, error, reload, setData } = useRemote<ForumPost>(`/forum/posts/${id}`, { fallback: 'Không thể tải bài viết.' });
    const actions = usePostActions({ onChange: setData, onDeleted: () => void navigate(paths.forum, { replace: true }) });
    usePageTitle(post?.title);
    return <div className="forum-detail">
        <Link className="back-link" to={paths.forum}><Icons.ArrowLeft size={16} /> Diễn đàn</Link>
        {error ? <PageError message={error} onRetry={() => void reload(true)} /> : !post ? <PageLoading reader /> : <>
            <PostCard post={post} actions={actions} saved={savedPosts.saved.includes(post.id)} onToggleSaved={savedPosts.toggle} full />
            <Discussion post={post} onChange={setData} canComment={actions.canComment(post)} />
        </>}
    </div>;
}
