import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import { api, errorMessage } from '../../api/client';
import { authPath, paths } from '../../app/paths';
import { Avatar } from '../../components/Avatar';
import { PageError } from '../../components/LoadState';
import { useRemote } from '../../hooks/useRemote';
import { useFeedback } from '../../state/feedback';
import { useSession } from '../../state/session';
import { useSocial } from '../../state/social';
import type { ForumComment, ForumPost } from '../../types';
import { timeAgo } from '../../../shared/timeAgo';
import { PostText } from './PostText';

interface DiscussionProps { post: ForumPost; onChange: (post: ForumPost) => void; canComment: boolean }
interface ReplyTarget { comment: ForumComment; root: ForumComment }
const authorOf = (comment: ForumComment) => comment.author_displayname || comment.displayname || comment.author_username || 'Thành viên';

/** Bình luận mở ngay trong bảng tin; chỉ tải khi người đọc bấm. */
export function InlineDiscussion({ id, canComment }: { id: number; canComment: boolean }) {
    const { data, error, reload, setData } = useRemote<ForumPost>(`/forum/posts/${id}`, { fallback: 'Không thể tải bình luận.' });
    if (error) return <PageError message={error} onRetry={() => void reload(true)} />;
    if (!data) return <p className="muted" role="status">Đang tải bình luận…</p>;
    return <Discussion post={data} onChange={setData} canComment={canComment} />;
}

export function Discussion({ post, onChange, canComment }: DiscussionProps) {
    const { user } = useSession();
    const [replying, setReplying] = useState<ReplyTarget | null>(null);
    const comments = post.comments || [];
    const total = comments.reduce((sum, comment) => sum + 1 + (comment.replies?.length || 0), 0);
    const add = (comment: ForumComment, root?: ForumComment) => {
        setReplying(null);
        onChange({
            ...post, comments_count: total + 1,
            comments: root ? comments.map(item => item.id === root.id ? { ...item, replies: [...(item.replies || []), comment] } : item) : [...comments, { ...comment, replies: [] }],
        });
    };
    const item = (comment: ForumComment, root: ForumComment) => <CommentText comment={comment} onReply={canComment ? () => setReplying({ comment, root }) : undefined} />;

    return <section className="forum-discussion" aria-label={`Bình luận về ${post.title}`}>
        <h2>{total ? `${total} bình luận` : 'Chưa có bình luận'}</h2>
        {comments.length > 0 && <ol className="forum-comments">{comments.map(comment => <li key={comment.id}>
            {item(comment, comment)}
            {Boolean(comment.replies?.length) && <ol>{comment.replies!.map(reply => <li key={reply.id}>{item(reply, comment)}</li>)}</ol>}
            {replying?.root.id === comment.id && <CommentForm key={replying.comment.id} postId={post.id} target={replying} onAdded={added => add(added, comment)} onCancel={() => setReplying(null)} />}
        </li>)}</ol>}
        {canComment ? <CommentForm postId={post.id} onAdded={added => add(added)} />
            : user ? <p className="muted">Bài này đã khóa bình luận.</p>
            : <p className="muted"><Link to={authPath('login', paths.forumPost(post.id))}>Đăng nhập</Link> để bình luận.</p>}
    </section>;
}

function CommentText({ comment, onReply }: { comment: ForumComment; onReply?: () => void }) {
    const { openProfile } = useSocial();
    return <div className="forum-comment">
        <Avatar seed={comment.author_avatar_seed} name={authorOf(comment)} size={32} />
        <div>
            <p className="forum-comment-meta"><button type="button" className="text-action" onClick={() => openProfile(comment.author_username)}>{authorOf(comment)}</button> <small className="muted">{timeAgo(comment.created_at)}</small></p>
            <p className="post-text"><PostText source={comment.text} /></p>
            {onReply && <button type="button" className="forum-reply-button" onClick={onReply}>Trả lời</button>}
        </div>
    </div>;
}

function CommentForm({ postId, target, onAdded, onCancel }: { postId: number; target?: ReplyTarget; onAdded: (comment: ForumComment) => void; onCancel?: () => void }) {
    const { showToast } = useFeedback();
    const [text, setText] = useState('');
    const [busy, setBusy] = useState(false);
    const label = target ? `Trả lời ${authorOf(target.comment)}` : 'Viết bình luận';
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (!text.trim() || busy) return;
        setBusy(true);
        try {
            const body = { text: text.trim(), ...(target && { parentId: target.root.id, replyToUserId: target.comment.user_id }) };
            const { comment } = await api<{ comment: ForumComment }>(`/forum/posts/${postId}/comments`, { method: 'POST', body, fallback: 'Chưa gửi được bình luận.' });
            setText('');
            onAdded(comment);
        } catch (error) { showToast(errorMessage(error)); }
        finally { setBusy(false); }
    };
    return <form className="forum-comment-form" onSubmit={event => void submit(event)}>
        <textarea aria-label={label} placeholder={label} rows={target ? 2 : 3} maxLength={5000} autoFocus={Boolean(target)} value={text} onChange={event => setText(event.target.value)} />
        <div>
            {onCancel && <button type="button" className="outline-btn small" onClick={onCancel}>Hủy</button>}
            <button type="submit" className="primary-btn small" disabled={busy || !text.trim()}>{busy ? 'Đang gửi…' : 'Gửi'}</button>
        </div>
    </form>;
}
