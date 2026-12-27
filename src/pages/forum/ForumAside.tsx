import { Link } from 'react-router';
import type { ApiPage } from '../../api/client';
import { paths } from '../../app/paths';
import { Avatar } from '../../components/Avatar';
import { useRemote } from '../../hooks/useRemote';
import { useSocial } from '../../state/social';
import type { ForumPost } from '../../types';
import { categoryName } from '../../../shared/forum';

export interface ForumStats {
    categories: Record<string, number>;
    totalPosts: number;
    totalComments: number;
    creators: Array<{ username: string; displayname: string; avatarSeed: string | null; postsCount: number; likesReceived: number }>;
}

export function ForumAside({ creators }: { creators: ForumStats['creators'] }) {
    const { openProfile } = useSocial();
    const hot = useRemote<ApiPage<ForumPost>>('/forum/posts?comments=none&limit=5&sort=hot', { paged: true }).data?.items || [];
    return <aside className="forum-aside">
        {hot.length > 0 && <section>
            <h2>Đang bàn nhiều</h2>
            <ul className="forum-hot">{hot.map(post => <li key={post.id}>
                <Link to={paths.forumPost(post.id)}>{post.title}</Link>
                <small className="muted">{categoryName(post.category)}, {post.comments_count || 0} bình luận, {post.likes_count || 0} thích</small>
            </li>)}</ul>
        </section>}
        {creators.length > 0 && <section>
            <h2>Thành viên tích cực</h2>
            <ul className="people-list">{creators.map(person => <li key={person.username}>
                <button type="button" className="person-link" onClick={() => openProfile(person.username)}>
                    <Avatar seed={person.avatarSeed} name={person.displayname} size={36} />
                    <span><strong>{person.displayname}</strong><small className="muted">{person.postsCount} bài, {person.likesReceived} lượt thích</small></span>
                </button>
            </li>)}</ul>
        </section>}
        <p className="muted">Bài có tiết lộ nội dung truyện thì đăng vào mục Spoil. <Link to={paths.rules}>Quy định cộng đồng</Link></p>
    </aside>;
}
