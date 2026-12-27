import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import { api, errorMessage } from '../../api/client';
import { authPath, paths } from '../../app/paths';
import { Avatar } from '../../components/Avatar';
import { Icons } from '../../components/Icons';
import { useFeedback } from '../../state/feedback';
import { useSession } from '../../state/session';
import { useSocial } from '../../state/social';
import type { Novel, Review } from '../../types';
import { clearCache } from '../../utils/sessionCache';

const MIN_LENGTH = 15;

interface ReviewsProps {
    novel: Novel;
    reviews: Review[] | null;
    completedChapters: number;
    nextChapterIndex: number;
    onPosted: () => void;
}

export function Reviews({ novel, reviews, completedChapters, nextChapterIndex, onPosted }: ReviewsProps) {
    const { user } = useSession();
    const { openProfile } = useSocial();
    const required = novel.type === 'oneshot' ? 1 : 3;
    const mine = user && reviews?.some(review => review.user_id === user.id);

    return <section className="content-box" aria-labelledby="reviews-title">
        <div className="content-box-heading"><h3 id="reviews-title">Đánh giá</h3></div>
        {!user ? <LoginInvitation novelId={novel.id} action="viết đánh giá" />
            : mine ? <p className="content-note"><Icons.CheckCircle size={16} /> Bạn đã đánh giá tác phẩm này rồi. Cảm ơn nhận xét của bạn!</p>
            : completedChapters >= required ? <ReviewForm novel={novel} onPosted={onPosted} />
            : <div className="content-note">
                <p>Đọc xong ít nhất <strong>{required} chương</strong> để gửi đánh giá. Bạn đã đọc xong <strong>{completedChapters}</strong> chương.</p>
                <Link className="outline-btn small" to={paths.reader(novel.id, nextChapterIndex)}>{completedChapters ? 'Đọc tiếp' : 'Đọc chương đầu'}</Link>
            </div>}
        {reviews && !reviews.length && <p className="muted">Chưa có đánh giá nào.</p>}
        {reviews && reviews.length > 0 && <ul className="discussion-list">{reviews.map(review => <li key={review.id} className="discussion-item">
            <div className="discussion-heading">
                <button type="button" className="discussion-author" onClick={() => openProfile(review.username)}>
                    <Avatar seed={review.avatarSeed} name={review.displayname} size={32} /><strong>{review.displayname || review.username}</strong>
                </button>
                <time>{review.date || new Date(review.created_at).toLocaleDateString('vi-VN')}</time>
            </div>
            <Stars value={review.stars} />
            <p>{review.text}</p>
        </li>)}</ul>}
    </section>;
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
    return <span className="stars" role="img" aria-label={`${value} trên 5 sao`}>
        {[1, 2, 3, 4, 5].map(star => <Icons.Star key={star} size={size} filled={star <= value} />)}
    </span>;
}

export function LoginInvitation({ novelId, action }: { novelId: number; action: string }) {
    return <p className="content-note"><Icons.Key size={16} /> <span><Link to={authPath('login', paths.novel(novelId))}>Đăng nhập</Link> để {action}.</span></p>;
}

function ReviewForm({ novel, onPosted }: { novel: Novel; onPosted: () => void }) {
    const { refreshUser } = useSession();
    const { showToast } = useFeedback();
    const [stars, setStars] = useState(5);
    const [text, setText] = useState('');
    const [busy, setBusy] = useState(false);
    const length = text.trim().length;
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (busy || length < MIN_LENGTH) return;
        setBusy(true);
        try {
            await api(`/reviews/${novel.id}`, { method: 'POST', body: { stars, text: text.trim() } });
            clearCache('novels', 'latestReviews');
            showToast('Đã gửi đánh giá.');
            onPosted();
            void refreshUser();
        } catch (error) { showToast(errorMessage(error)); setBusy(false); }
    };
    return <form className="discussion-form" onSubmit={event => void submit(event)}>
        <fieldset className="star-picker"><legend>Đánh giá của bạn</legend>
            {[1, 2, 3, 4, 5].map(value => <label key={value} title={`${value} sao`}>
                <input type="radio" name="stars" className="sr-only" checked={stars === value} onChange={() => setStars(value)} aria-label={`${value} sao`} />
                <Icons.Star size={22} filled={value <= stars} />
            </label>)}
        </fieldset>
        <textarea aria-label="Nhận xét về truyện" placeholder="Nhận xét của bạn về truyện…" maxLength={5000} value={text} onChange={event => setText(event.target.value)} />
        <div className="discussion-form-actions">
            <span className="muted">{length < MIN_LENGTH ? `Cần ít nhất ${MIN_LENGTH} ký tự` : ''}</span>
            <button className="primary-btn small" disabled={busy || length < MIN_LENGTH}>{busy ? 'Đang gửi…' : 'Gửi đánh giá'}</button>
        </div>
    </form>;
}
