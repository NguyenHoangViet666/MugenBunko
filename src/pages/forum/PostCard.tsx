import { useState } from 'react';
import { Link } from 'react-router';
import { paths } from '../../app/paths';
import { Avatar } from '../../components/Avatar';
import { Icons } from '../../components/Icons';
import { useSocial } from '../../state/social';
import type { ForumPost } from '../../types';
import { timeAgo } from '../../utils/timeAgo';
import { categoryId, categoryName } from './categories';
import { InlineDiscussion } from './Discussion';
import { postImages, splitImages } from './postContent';
import { PostImages } from './PostImages';
import { PostText } from './PostText';
import type { PostActions } from './usePostActions';

interface PostCardProps {
    post: ForumPost;
    actions: PostActions;
    saved: boolean;
    onToggleSaved: (id: number) => void;
    /** Trang của riêng bài viết: hiện trọn nội dung, không cần nút mở bình luận. */
    full?: boolean;
}
const LONG_TEXT = 420;

export function PostCard({ post, actions, saved, onToggleSaved, full = false }: PostCardProps) {
    const { openProfile } = useSocial();
    const [revealed, setRevealed] = useState(full);
    const [discussing, setDiscussing] = useState(false);
    const { text } = splitImages(post.content);
    const long = !full && (text.length > LONG_TEXT || text.split('\n').length > 8);
    const name = post.author_displayname || post.author_name || post.author_username || 'Thành viên';
    const link = paths.forumPost(post.id);
    const Title = full ? 'h1' : 'h2';

    return <article className={`forum-post ${full ? 'is-full' : ''}`}>
        <header className="forum-post-header">
            <button type="button" className="person-link" onClick={() => openProfile(post.author_username)}>
                <Avatar seed={post.author_avatar_seed} name={name} size={40} />
                <span><strong>{name}</strong><small className="muted">{timeAgo(post.created_at)}</small></span>
            </button>
            <Link className="forum-post-channel" to={`${paths.forum}?channel=${encodeURIComponent(categoryId(post.category))}`}>{categoryName(post.category)}</Link>
        </header>
        <Title className="forum-post-title">{full ? post.title : <Link to={link}>{post.title}</Link>}</Title>
        {!revealed && categoryId(post.category) === 'spoil' ? <p className="forum-post-warning">Bài này tiết lộ nội dung truyện. <button type="button" className="text-action" onClick={() => setRevealed(true)}>Vẫn xem</button></p> : <>
            {text && <p className={`post-text ${long ? 'is-clamped' : ''}`}><PostText source={text} /></p>}
            {long && <Link className="forum-post-more" to={link}>Đọc hết bài</Link>}
            <PostImages images={postImages(post)} />
        </>}
        <footer className="forum-post-actions">
            <button type="button" className={post.is_liked ? 'is-on' : ''} aria-pressed={Boolean(post.is_liked)} aria-label={`Thích, ${post.likes_count || 0} lượt`} onClick={() => void actions.like(post)}><Icons.Heart size={16} filled={Boolean(post.is_liked)} /> {post.likes_count || 0}</button>
            {!full && <button type="button" aria-expanded={discussing} aria-label={`Bình luận, ${post.comments_count || 0} lượt`} onClick={() => setDiscussing(open => !open)}><Icons.MessageSquare size={16} /> {post.comments_count || 0}</button>}
            <button type="button" className={saved ? 'is-on' : ''} aria-pressed={saved} onClick={() => onToggleSaved(post.id)}><Icons.Bookmark size={16} filled={saved} /> {saved ? 'Đã lưu' : 'Lưu'}</button>
            <button type="button" onClick={() => void actions.share(post)}><Icons.Share size={16} /> Chia sẻ</button>
            {actions.canLock && <button type="button" onClick={() => void actions.lock(post)}>{post.restrictComments ? <><Icons.Unlock size={16} /> Mở bình luận</> : <><Icons.Lock size={16} /> Khóa bình luận</>}</button>}
            {actions.canDelete(post) && <button type="button" className="is-danger" onClick={() => void actions.remove(post)}><Icons.Trash size={16} /> Xóa bài</button>}
        </footer>
        {discussing && <InlineDiscussion id={post.id} canComment={actions.canComment(post)} />}
    </article>;
}
