import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link } from 'react-router';
import { api, errorMessage } from '../../api/client';
import { paths } from '../../app/paths';
import { Avatar } from '../../components/Avatar';
import { PageError, PageLoading } from '../../components/LoadState';
import { FriendButton } from '../../components/PublicProfileDialog';
import { useRemote } from '../../hooks/useRemote';
import { useSession } from '../../state/session';
import { useSocial } from '../../state/social';
import type { Friend } from '../../state/social';
import { getTierName } from '../../utils/levelHelper';

function People({ people, action }: { people: Friend[]; action?: (person: Friend) => ReactNode }) {
    return <ul className="people-list">{people.map(person => <li key={person.id}>
        <Link className="person-link" to={paths.user(person.username)}>
            <Avatar seed={person.avatarSeed} name={person.displayname} size={44} />
            <span><strong>{person.displayname}</strong><small className="muted">@{person.username}{person.level ? `, cấp ${getTierName(person.level)}` : ''}</small></span>
        </Link>
        {action?.(person)}
    </li>)}</ul>;
}

export function ProfileFriends({ username, own }: { username: string; own: boolean }) {
    return own ? <OwnFriends /> : <PublicFriends username={username} />;
}

function PublicFriends({ username }: { username: string }) {
    const { user } = useSession();
    const { data, error, reload } = useRemote<{ friends: Friend[] }>(`/social/friends/user/${encodeURIComponent(username)}`, { fallback: 'Không thể tải danh sách bạn bè.' });
    if (error) return <PageError message={error} onRetry={() => void reload(true)} />;
    if (!data) return <PageLoading />;
    if (!data.friends.length) return <div className="empty-page"><h2>Chưa có bạn bè</h2></div>;
    return <People people={data.friends} action={person => user && person.id !== user.id && <FriendButton userId={person.id} />} />;
}

function OwnFriends() {
    const { friends, received, sent, removeFriend } = useSocial();
    return <div className="profile-friends">
        {received.length > 0 && <section>
            <h2>Lời mời đang chờ ({received.length})</h2>
            <People people={received} action={person => <span className="profile-actions">
                <FriendButton userId={person.id} />
                <button type="button" className="outline-btn small" onClick={() => void removeFriend(person.id)}>Từ chối</button>
            </span>} />
        </section>}
        <FindPeople />
        {sent.length > 0 && <section>
            <h2>Lời mời đã gửi ({sent.length})</h2>
            <People people={sent} action={person => <FriendButton userId={person.id} />} />
        </section>}
        <section>
            <h2>Bạn bè ({friends.length})</h2>
            {friends.length ? <People people={friends} action={person => <FriendButton userId={person.id} />} />
                : <p className="muted">Chưa có ai. Tìm một người ở trên rồi gửi lời mời kết bạn.</p>}
        </section>
    </div>;
}

function FindPeople() {
    const [text, setText] = useState('');
    const [found, setFound] = useState<Friend[] | null>(null);
    const [error, setError] = useState('');
    const search = async (event: FormEvent) => {
        event.preventDefault();
        if (!text.trim()) return;
        setError('');
        try { setFound(await api<Friend[]>(`/social/users/search?q=${encodeURIComponent(text.trim())}`)); }
        catch (problem) { setError(errorMessage(problem)); }
    };
    return <section>
        <h2>Tìm người dùng</h2>
        <form className="people-search" role="search" onSubmit={event => void search(event)}>
            <input type="search" aria-label="Tên hiển thị hoặc tên đăng nhập" placeholder="Tên hiển thị hoặc tên đăng nhập" value={text} onChange={event => setText(event.target.value)} />
            <button type="submit" className="primary-btn">Tìm</button>
        </form>
        {error && <p role="alert">{error}</p>}
        {found && (found.length ? <People people={found} action={person => <FriendButton userId={person.id} />} />
            : <p className="muted" role="status">Không có ai khớp với tên này.</p>)}
    </section>;
}
