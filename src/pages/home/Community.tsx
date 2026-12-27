import { Link } from 'react-router';
import { paths } from '../../app/paths';
import { Avatar } from '../../components/Avatar';
import { Icons } from '../../components/Icons';
import { useRemote } from '../../hooks/useRemote';
import type { Comment, ForumPost, Review, User } from '../../types';
import { calculateUserLevel } from '../../../shared/levels';
import { timeAgo } from '../../../shared/timeAgo';

type Latest<T> = T & { novelId: number; novelTitle: string };
const noPosts: ForumPost[] = [];

export function Community() {
    const { data: posts } = useRemote<ForumPost[]>('/forum/posts?comments=none&limit=5&sort=hot');
    const { data: comments } = useRemote<Latest<Comment>[]>('/comments/global/latest', { cache: { name: 'latestComments' } });
    const { data: reviews } = useRemote<Latest<Review>[]>('/reviews/global/latest', { cache: { name: 'latestReviews' } });
    const { data: members } = useRemote<User[]>('/social/wibu-ranking');
    const thoughts = [...(reviews || []).map(item => ({ ...item, key: `r${item.id}` })), ...(comments || []).map(item => ({ ...item, key: `c${item.id}`, stars: 0 }))]
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 4);

    return <section aria-labelledby="home-community">
        <div className="home-heading"><h2 id="home-community">Cộng đồng</h2><Link to={paths.forum}>Vào diễn đàn</Link></div>
        <div className="home-community">
            <div><h3>Đang bàn tán</h3>
                <ul className="topic-list">{(posts || noPosts).map(post => <li key={post.id}><Link to={paths.forumPost(post.id)}><strong>{post.title}</strong>
                    <span>{post.author_displayname || post.author_username}, {Number(post.comments_count) || 0} trả lời</span></Link></li>)}</ul>
                {posts && !posts.length && <p className="muted">Diễn đàn chưa có bài nào. <Link to={paths.forum}>Mở đầu một chủ đề</Link></p>}</div>
            <div><h3>Độc giả nói gì</h3>
                <ul className="thought-list">{thoughts.map(item => <li key={item.key}>
                    <Avatar seed={item.avatarSeed} name={item.displayname || item.username} size={36} />
                    <div><p><strong>{item.displayname || item.username}</strong>{item.stars > 0 && <span className="novel-stars"><Icons.Star size={12} /> {item.stars}</span>} <time dateTime={item.created_at}>{timeAgo(item.created_at)}</time></p>
                        <p className="thought-text">{item.text}</p><Link to={paths.novel(item.novelId)}>{item.novelTitle}</Link></div>
                </li>)}</ul>
                {comments && reviews && !thoughts.length && <p className="muted">Chưa có bình luận nào. Đọc xong một chương, để lại vài lời nhé.</p>}</div>
            <div><h3>Thành viên tích cực</h3>
                <ol className="member-list">{(members || []).map(member => <li key={member.id}><Link to={paths.user(member.username)}>
                    <Avatar seed={member.avatarSeed} name={member.displayname} size={36} /><span><strong>{member.displayname || member.username}</strong>
                        <span>Hạng {calculateUserLevel(member.xp).tierName}, {Number(member.xp).toLocaleString('vi-VN')} XP</span></span></Link></li>)}</ol></div>
        </div>
    </section>;
}
