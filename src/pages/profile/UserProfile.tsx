import { Link, useParams, useSearchParams } from 'react-router';
import { usePageTitle } from '../../app/pageTitle';
import { paths } from '../../app/paths';
import { PageError, PageLoading } from '../../components/LoadState';
import { useRemote } from '../../hooks/useRemote';
import { useSession } from '../../state/session';
import type { User } from '../../types';
import { ProfileFriends } from './ProfileFriends';
import { ProfileHeader } from './ProfileHeader';
import { ProfilePosts } from './ProfilePosts';
import { ProfileSettings } from './ProfileSettings';
import { ProfileWorks } from './ProfileWorks';
import '../../styles/profile.css';

const tabs = [['works', 'Tác phẩm'], ['posts', 'Bài viết diễn đàn'], ['friends', 'Bạn bè'], ['settings', 'Cài đặt']] as const;

export default function UserProfile() {
    const { username } = useParams();
    const { user } = useSession();
    const own = !username || username === user?.username;
    const { data, error, reload } = useRemote<{ user: User }>(own ? null : `/auth/user/${encodeURIComponent(username)}`, { fallback: 'Không thể tải hồ sơ thành viên.' });
    const profile = own ? user : data?.user;
    usePageTitle(profile && !own ? profile.displayname : '');

    if (error) return <PageError message={error} onRetry={() => void reload(true)} />;
    if (!profile) return <PageLoading />;
    // key: chuyển sang người khác thì mọi danh sách bắt đầu lại từ trang đầu.
    return <Profile key={profile.username} profile={profile} own={own} />;
}

function Profile({ profile, own }: { profile: User; own: boolean }) {
    const [params] = useSearchParams();
    const available = own ? tabs : tabs.filter(([id]) => id !== 'settings');
    const tab = available.find(([id]) => id === params.get('tab'))?.[0] || 'works';
    const base = own ? paths.profile : paths.user(profile.username);
    return <div className="page-view profile-page">
        <ProfileHeader profile={profile} own={own} />
        <nav className="profile-tabs" aria-label="Các mục trong hồ sơ">
            {available.map(([id, label]) => <Link key={id} className="profile-tab-btn" to={id === 'works' ? base : `${base}?tab=${id}`}
                aria-current={tab === id ? 'page' : undefined}>{label}</Link>)}
        </nav>
        {tab === 'works' && <ProfileWorks profile={profile} own={own} />}
        {tab === 'posts' && <ProfilePosts username={profile.username} own={own} />}
        {tab === 'friends' && <ProfileFriends username={profile.username} own={own} />}
        {tab === 'settings' && <ProfileSettings user={profile} />}
    </div>;
}
