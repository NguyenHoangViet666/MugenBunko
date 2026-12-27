import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { api, errorMessage } from '../api/client';
import { paths } from '../app/paths';
import { useSession } from '../state/session';
import { useSocial } from '../state/social';
import type { User } from '../types';
import { formatDate } from '../utils/dateFormatter';
import { roleNames } from '../../shared/roles';
import { Avatar } from './Avatar';
import { Dialog } from './Dialog';
import { Icons } from './Icons';

export function PublicProfileDialog({ username, onClose }: { username: string; onClose: () => void }) {
    const navigate = useNavigate();
    const { user } = useSession();
    const [profile, setProfile] = useState<User | null>(null);
    const [error, setError] = useState('');
    useEffect(() => {
        const controller = new AbortController();
        api<{ user: User }>(`/auth/user/${encodeURIComponent(username)}`, { signal: controller.signal, fallback: 'Không thể tải hồ sơ thành viên.' })
            .then(data => setProfile(data.user))
            .catch(reason => { if (!controller.signal.aborted) setError(errorMessage(reason)); });
        return () => controller.abort();
    }, [username]);

    return <Dialog title="Hồ sơ thành viên" label="Hồ sơ thành viên" size="small" onClose={onClose}>
        {error ? <p role="alert">{error}</p> : !profile ? <p role="status">Đang tải hồ sơ…</p> : <div className="profile-card">
            <Avatar seed={profile.avatarSeed} name={profile.displayname} size={80} />
            <div><h4>{profile.displayname}</h4><span className="muted">@{profile.username}</span></div>
            <ul className="profile-card-roles">{profile.roles?.map(role => <li key={role}>{roleNames[role]}</li>)}</ul>
            <p className="profile-card-bio">{profile.bio || 'Thành viên này chưa cập nhật phần giới thiệu.'}</p>
            <small className="muted">Ngày gia nhập: {formatDate(profile.dateJoined || profile.date_joined)}</small>
            {user && user.username !== profile.username && <div className="dialog-actions">
                <button type="button" className="outline-btn small" onClick={() => { onClose(); void navigate(paths.user(profile.username)); }}><Icons.User size={14} /> Xem hồ sơ</button>
                <FriendButton userId={profile.id} />
            </div>}
        </div>}
    </Dialog>;
}

/** Nút kết bạn đổi theo quan hệ hiện tại giữa hai người. */
export function FriendButton({ userId }: { userId: number }) {
    const { friendshipWith, sendRequest, acceptRequest, removeFriend } = useSocial();
    switch (friendshipWith(userId)) {
        case 'friend': return <button type="button" className="outline-btn small" onClick={() => void removeFriend(userId)}><Icons.Trash size={14} /> Hủy kết bạn</button>;
        case 'received': return <button type="button" className="primary-btn small" onClick={() => void acceptRequest(userId)}><Icons.CheckCircle size={14} /> Đồng ý</button>;
        case 'sent': return <button type="button" className="outline-btn small" onClick={() => void removeFriend(userId)}><Icons.Clock size={14} /> Hủy lời mời</button>;
        default: return <button type="button" className="primary-btn small" onClick={() => void sendRequest(userId)}><Icons.Plus size={14} /> Kết bạn</button>;
    }
}
