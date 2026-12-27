import { useCallback, useState } from 'react';
import { api, errorMessage } from '../../api/client';
import { paths } from '../../app/paths';
import { useFeedback } from '../../state/feedback';
import { useSession } from '../../state/session';
import type { ForumPost } from '../../types';

const SAVED_KEY = 'mugen_saved_forum_posts';

/** Bài đã lưu chỉ nằm trên thiết bị này. */
export function useSavedPosts() {
    const [saved, setSaved] = useState<number[]>(() => {
        try { return (JSON.parse(localStorage.getItem(SAVED_KEY) || '[]') as unknown[]).filter((id): id is number => Number.isSafeInteger(id)); }
        catch { return []; }
    });
    const toggle = useCallback((id: number) => setSaved(current => {
        const next = current.includes(id) ? current.filter(item => item !== id) : [id, ...current].slice(0, 500);
        try { localStorage.setItem(SAVED_KEY, JSON.stringify(next)); } catch { /* Chỉ giữ cho phiên này. */ }
        return next;
    }), []);
    return { saved, toggle };
}

interface Handlers { onChange: (post: ForumPost) => void; onDeleted: (id: number) => void }

export function usePostActions({ onChange, onDeleted }: Handlers) {
    const { user, hasRole } = useSession();
    const { showToast, confirm } = useFeedback();
    const attempt = async (work: () => Promise<void>) => { try { await work(); } catch (error) { showToast(errorMessage(error)); } };
    return {
        canDelete: (post: ForumPost) => Boolean(user) && (post.author_id === user!.id || hasRole('admin')),
        canLock: hasRole('admin'),
        canComment: (post: ForumPost) => Boolean(user) && (!post.restrictComments || hasRole('admin', 'moderator')),
        like: (post: ForumPost) => attempt(async () => {
            if (!user) { showToast('Đăng nhập để thích bài viết.'); return; }
            const data = await api<{ isLiked: boolean; likesCount: number }>(`/forum/posts/${post.id}/like`, { method: 'POST' });
            onChange({ ...post, is_liked: data.isLiked, likes_count: data.likesCount });
        }),
        lock: (post: ForumPost) => attempt(async () => {
            const restrict = !post.restrictComments;
            await api(`/forum/posts/${post.id}/restrict-comments`, { method: 'PUT', body: { restrict } });
            onChange({ ...post, restrictComments: restrict });
            showToast(restrict ? 'Đã khóa bình luận. Chỉ ban quản trị còn bình luận được.' : 'Đã mở lại bình luận cho mọi người.');
        }),
        remove: (post: ForumPost) => attempt(async () => {
            if (!await confirm(`Xóa bài “${post.title}” cùng mọi bình luận?`)) return;
            await api(`/forum/posts/${post.id}`, { method: 'DELETE' });
            showToast('Đã xóa bài viết.');
            onDeleted(post.id);
        }),
        share: (post: ForumPost) => attempt(async () => {
            const url = window.location.origin + paths.forumPost(post.id);
            try { await navigator.clipboard.writeText(url); showToast('Đã chép liên kết bài viết.'); }
            catch { showToast(`Liên kết bài viết: ${url}`); }
        }),
    };
}
export type PostActions = ReturnType<typeof usePostActions>;
