import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorMessage } from '../../api/client';
import { Avatar } from '../../components/Avatar';
import { PageError } from '../../components/LoadState';
import { ReasonDialog } from '../../components/ReasonDialog';
import { useRemote } from '../../hooks/useRemote';
import { useFeedback } from '../../state/feedback';
import { useSession } from '../../state/session';
import { useSocial } from '../../state/social';
import type { Comment, Novel } from '../../types';
import { clearCache } from '../../utils/sessionCache';
import { LoginInvitation } from './Reviews';

export function Comments({ novel }: { novel: Novel }) {
    const { user, refreshUser } = useSession();
    const { showToast } = useFeedback();
    const { data, error, reload } = useRemote<Comment[]>(`/comments/${novel.id}`, { fallback: 'Không thể tải bình luận.' });
    const [replyTo, setReplyTo] = useState<{ root: number; comment: Comment } | null>(null);
    const [reporting, setReporting] = useState<number | null>(null);
    const threads = useMemo(() => (data || []).filter(comment => comment.parent_id === null)
        .map(root => ({ ...root, replies: (data || []).filter(comment => comment.parent_id === root.id) })), [data]);

    const post = async (text: string, parentId?: number, replyToUserId?: number) => {
        try {
            await api(`/comments/${novel.id}`, { method: 'POST', body: { text, parentId, replyToUserId } });
            clearCache('latestComments');
            await reload(true);
            void refreshUser();
            return true;
        } catch (reason) { showToast(errorMessage(reason)); return false; }
    };
    const report = async (reason: string) => {
        try {
            await api(`/comments/${reporting}/report`, { method: 'POST', body: { reason } });
            showToast('Đã gửi báo cáo tới kiểm duyệt viên.');
            return true;
        } catch (failure) { showToast(errorMessage(failure)); return false; }
    };
    const render = (comment: Comment, root: number) => <CommentRow comment={comment} canAct={Boolean(user)}
        onReply={() => setReplyTo({ root, comment })} onReport={() => setReporting(comment.id)} />;

    return <section className="content-box" aria-labelledby="comments-title">
        <div className="content-box-heading"><h3 id="comments-title">Bình luận</h3></div>
        {user ? <CommentForm label="Bình luận của bạn" placeholder="Viết bình luận của bạn…" submitLabel="Gửi bình luận" onSubmit={post} />
            : <LoginInvitation novelId={novel.id} action="viết bình luận" />}
        {error && <PageError message={error} onRetry={() => void reload(true)} />}
        {data && !threads.length && <p className="muted">Chưa có bình luận nào. Hãy là người đầu tiên!</p>}
        <ul className="discussion-list">{threads.map(thread => <li key={thread.id} className="discussion-item">
            {render(thread, thread.id)}
            {(thread.replies.length > 0 || replyTo?.root === thread.id) && <div className="discussion-replies">
                {thread.replies.map(reply => <div key={reply.id} className="discussion-reply">{render(reply, thread.id)}</div>)}
                {replyTo?.root === thread.id && <CommentForm key={replyTo.comment.id} autoFocus label={`Trả lời ${replyTo.comment.displayname}`} placeholder="Viết phản hồi…" submitLabel="Gửi phản hồi"
                    initial={replyTo.comment.user_id === user?.id ? '' : `@${replyTo.comment.displayname} `}
                    onCancel={() => setReplyTo(null)}
                    onSubmit={async text => { const done = await post(text, thread.id, replyTo.comment.user_id); if (done) setReplyTo(null); return done; }} />}
            </div>}
        </li>)}</ul>
        {reporting !== null && <ReasonDialog title="Báo cáo bình luận" fieldLabel="Bình luận này vi phạm điều gì?" submitLabel="Gửi báo cáo" required
            onSubmit={report} onClose={() => setReporting(null)} />}
    </section>;
}

function CommentRow({ comment, canAct, onReply, onReport }: { comment: Comment; canAct: boolean; onReply: () => void; onReport: () => void }) {
    const { openProfile } = useSocial();
    return <>
        <div className="discussion-heading">
            <button type="button" className="discussion-author" onClick={() => openProfile(comment.username)}>
                <Avatar seed={comment.avatarSeed} name={comment.displayname} size={28} /><strong>{comment.displayname || comment.username}</strong>
            </button>
            <time>{comment.date || new Date(comment.created_at).toLocaleDateString('vi-VN')}</time>
        </div>
        <p>{comment.text}</p>
        {canAct && <div className="discussion-actions">
            <button type="button" className="text-link-btn" onClick={onReply}>Phản hồi</button>
            <button type="button" className="text-link-btn" onClick={onReport}>Báo cáo</button>
        </div>}
    </>;
}

interface CommentFormProps { label: string; placeholder: string; submitLabel: string; initial?: string; autoFocus?: boolean; onSubmit: (text: string) => Promise<boolean>; onCancel?: () => void }

function CommentForm({ label, placeholder, submitLabel, initial = '', autoFocus, onSubmit, onCancel }: CommentFormProps) {
    const [text, setText] = useState(initial);
    const [busy, setBusy] = useState(false);
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (busy || !text.trim()) return;
        setBusy(true);
        if (await onSubmit(text.trim())) setText('');
        setBusy(false);
    };
    return <form className="discussion-form" onSubmit={event => void submit(event)}>
        <textarea aria-label={label} placeholder={placeholder} maxLength={5000} value={text} autoFocus={autoFocus} onChange={event => setText(event.target.value)} />
        <div className="discussion-form-actions">
            {onCancel && <button type="button" className="outline-btn small" onClick={onCancel}>Hủy</button>}
            <button className="primary-btn small" disabled={busy || !text.trim()}>{busy ? 'Đang gửi…' : submitLabel}</button>
        </div>
    </form>;
}
