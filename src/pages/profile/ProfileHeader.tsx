import { useState } from 'react';
import { Link } from 'react-router';
import { api, errorMessage } from '../../api/client';
import { paths } from '../../app/paths';
import { Avatar } from '../../components/Avatar';
import { FriendButton } from '../../components/PublicProfileDialog';
import { useFeedback } from '../../state/feedback';
import { useSession } from '../../state/session';
import type { User } from '../../types';
import { formatDate } from '../../utils/dateFormatter';
import { calculateUserLevel, getTierName } from '../../../shared/levels';
import { roleNames } from '../../../shared/roles';

export function ProfileHeader({ profile, own }: { profile: User; own: boolean }) {
    const { user } = useSession();
    const roles = profile.roles?.filter(role => role !== 'reader') || [];
    return <header className="profile-header">
        <Avatar seed={profile.avatarSeed} name={profile.displayname} size={112} />
        <div className="profile-identity">
            <h1>{profile.displayname}</h1>
            <p className="muted">@{profile.username}, tham gia từ {formatDate(profile.dateJoined || profile.date_joined)}</p>
            {roles.length > 0 && <ul className="profile-roles">{roles.map(role => <li key={role}>{roleNames[role]}</li>)}</ul>}
            <p className="profile-bio">{profile.bio || (own ? 'Bạn chưa viết lời giới thiệu.' : 'Người này chưa viết lời giới thiệu.')}</p>
            <div className="profile-actions">
                {own ? <Link className="outline-btn small" to={paths.profileSettings}>Chỉnh sửa hồ sơ</Link> : user && <FriendButton userId={profile.id} />}
                {own && !profile.roles.includes('author') && <AuthorRequest profile={profile} />}
            </div>
        </div>
        <ReaderLevel xp={profile.xp} />
    </header>;
}

function ReaderLevel({ xp }: { xp: number }) {
    const level = calculateUserLevel(xp);
    const left = level.nextTierXpNeeded - level.currentXpInTier;
    return <section className="profile-level" aria-label="Cấp bậc độc giả">
        <p><strong>{level.tierName}</strong> <span className="muted">{(Number(xp) || 0).toLocaleString('vi-VN')} XP</span></p>
        <progress max={100} value={level.progressPercentage} aria-label={`Tiến độ cấp ${level.tierName}`} />
        <p className="muted">{level.nextTierXpNeeded ? `Còn ${left.toLocaleString('vi-VN')} XP nữa là lên cấp ${getTierName(level.level + 1)}` : 'Đã ở cấp cao nhất'}</p>
    </section>;
}

function AuthorRequest({ profile }: { profile: User }) {
    const { updateUser } = useSession();
    const { showToast } = useFeedback();
    const [sending, setSending] = useState(false);
    if (profile.author_request === 'pending') return <span className="muted">Yêu cầu làm tác giả đang chờ duyệt</span>;
    const rejected = profile.author_request === 'rejected';
    const send = async () => {
        setSending(true);
        try {
            updateUser((await api<{ user: User }>('/auth/request-author-role', { method: 'POST', body: { userId: profile.id } })).user);
            showToast('Đã gửi yêu cầu làm tác giả. Quản trị viên sẽ xem và trả lời bạn.');
        } catch (error) { showToast(errorMessage(error)); }
        finally { setSending(false); }
    };
    return <>
        {rejected && <span className="muted">Yêu cầu làm tác giả lần trước chưa được duyệt.</span>}
        <button type="button" className="outline-btn small" disabled={sending} onClick={() => void send()}>{rejected ? 'Gửi lại yêu cầu' : 'Đăng ký làm tác giả'}</button>
    </>;
}
