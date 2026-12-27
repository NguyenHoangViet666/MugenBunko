import { useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorMessage } from '../../api/client';
import { uploadImage } from '../../api/upload';
import { Avatar } from '../../components/Avatar';
import ChangePasswordForm from '../../components/ChangePasswordForm';
import { useFeedback } from '../../state/feedback';
import { themeNames, themes, usePreferences } from '../../state/preferences';
import { useSession } from '../../state/session';
import type { User } from '../../types';

export function ProfileSettings({ user }: { user: User }) {
    const { changePassword } = useSession();
    const { theme, setTheme } = usePreferences();
    return <div className="profile-settings">
        <EditProfile user={user} />
        <section>
            <h2>Giao diện</h2>
            <div className="segmented" role="group" aria-label="Màu giao diện">
                {themes.map(name => <button key={name} type="button" aria-pressed={theme === name} onClick={() => setTheme(name)}>{themeNames[name]}</button>)}
            </div>
        </section>
        <ChangePasswordForm email={user.email} changePassword={changePassword} />
    </div>;
}

function EditProfile({ user }: { user: User }) {
    const { updateUser } = useSession();
    const { showToast } = useFeedback();
    const [displayname, setDisplayname] = useState(user.displayname);
    const [bio, setBio] = useState(user.bio || '');
    const [avatarSeed, setAvatarSeed] = useState(user.avatarSeed || '');
    const [busy, setBusy] = useState(false);
    const run = async (work: () => Promise<void>) => {
        setBusy(true);
        try { await work(); }
        catch (error) { showToast(errorMessage(error)); }
        finally { setBusy(false); }
    };
    const save = (event: FormEvent) => {
        event.preventDefault();
        void run(async () => {
            const data = await api<{ user: User }>('/auth/update-profile', { method: 'POST', body: { userId: user.id, displayname: displayname.trim(), bio, avatarSeed }, fallback: 'Chưa lưu được hồ sơ.' });
            updateUser(data.user);
            showToast('Đã lưu hồ sơ.');
        });
    };
    return <form className="profile-form" onSubmit={save}>
        <h2>Hồ sơ</h2>
        <div className="profile-avatar-edit">
            <Avatar seed={avatarSeed} name={displayname} size={80} />
            <div>
                <p className="field-label">Ảnh đại diện</p>
                <div className="profile-actions">
                    <label className="outline-btn small file-button">Tải ảnh lên
                        <input type="file" accept="image/*" disabled={busy} onChange={event => {
                            const file = event.target.files?.[0];
                            event.target.value = '';
                            if (file) void run(async () => { setAvatarSeed(await uploadImage(file, 'avatar')); showToast('Đã tải ảnh lên. Bấm Lưu hồ sơ để dùng ảnh này.'); });
                        }} />
                    </label>
                    <button type="button" className="outline-btn small" disabled={busy} onClick={() => setAvatarSeed(Math.random().toString(36).slice(2, 10))}>Vẽ ngẫu nhiên</button>
                </div>
            </div>
        </div>
        <label className="field">Tên hiển thị<input type="text" required maxLength={100} value={displayname} onChange={event => setDisplayname(event.target.value)} /></label>
        <label className="field">Giới thiệu<textarea maxLength={5000} rows={4} value={bio} onChange={event => setBio(event.target.value)} /></label>
        <button type="submit" className="primary-btn" disabled={busy || !displayname.trim()}>Lưu hồ sơ</button>
    </form>;
}
