import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { passwordError } from '../../shared/passwordPolicy';
import { NewPasswordFields } from '@/components/account/PasswordFields';
import { ImageUpload } from '@/components/content/ImageUpload';
import { Actions, Avatar, Button, Field, Notice, PasswordField, Screen, Section, Segmented, TextButton, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useToast } from '@/context/ToastContext';
import { useTask } from '@/hooks/useTask';
import { InputError } from '@/services/api/client';
import { clearReadingProgress } from '@/services/storage/readingProgress';
import type { User } from '@/types';
import { confirmAction } from '@/utils/confirm';

const looks = [['system', 'Theo máy'], ['light', 'Sáng'], ['dark', 'Tối']] as const;

export default function SettingsScreen() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { preference, setPreference } = usePreferences();
  return <Screen title="Cài đặt">
    {user && <EditProfile key={user.id} user={user} />}
    <Section title="Giao diện"><Segmented label="Màu giao diện" options={looks} value={preference} onChange={setPreference} /></Section>
    {user && <ChangePassword />}
    <Section title="Dữ liệu trên máy">
      <Txt muted>{user ? 'Xóa bản sao tiến độ đọc trên máy này. Bản trong tài khoản vẫn còn và được tải lại.' : 'Xóa các truyện đang đọc dở trên máy này. Việc này không lấy lại được.'}</Txt>
      <Button title="Xóa tiến độ trên máy" onPress={() => confirmAction('Xóa tiến độ đọc trên máy này?', 'Xóa', () => void clearReadingProgress(user?.id ?? null).then(() => showToast('Đã xóa tiến độ trên máy.')))} style={{ alignSelf: 'flex-start' }} />
    </Section>
  </Screen>;
}

function EditProfile({ user }: { user: User }) {
  const { updateProfile } = useAuth();
  const { showToast } = useToast();
  const [displayname, setDisplayname] = useState(user.displayname);
  const [bio, setBio] = useState(user.bio || '');
  const [avatarSeed, setAvatarSeed] = useState(user.avatarSeed || user.username);
  const { busy, error, run } = useTask();
  const save = () => run(async () => {
    if (!displayname.trim()) throw new InputError('Nhập tên hiển thị.');
    await updateProfile({ displayname: displayname.trim(), bio, avatarSeed });
    showToast('Đã lưu hồ sơ.');
  });
  return <Section title="Hồ sơ">
    <View style={styles.avatar}><Avatar seed={avatarSeed} name={displayname} size={72} />
      <View style={{ flex: 1, gap: 8 }}><ImageUpload label="Tải ảnh đại diện" onChange={setAvatarSeed} /><Actions><Button title="Vẽ ngẫu nhiên" onPress={() => setAvatarSeed(Math.random().toString(36).slice(2, 10))} /></Actions></View></View>
    <Field label="Tên hiển thị" value={displayname} onChangeText={setDisplayname} maxLength={100} />
    <Field label="Giới thiệu" value={bio} onChangeText={setBio} multiline maxLength={5000} />
    <Notice message={error} />
    <Button kind="primary" title="Lưu hồ sơ" busy={busy} onPress={() => void save()} />
  </Section>;
}

function ChangePassword() {
  const router = useRouter();
  const { changePassword } = useAuth();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const { busy, error, run } = useTask();
  const submit = () => run(async () => {
    if (!current) throw new InputError('Nhập mật khẩu hiện tại.');
    const invalid = passwordError(password, confirm);
    if (invalid) throw new InputError(invalid);
    if (password === current) throw new InputError('Mật khẩu mới phải khác mật khẩu hiện tại.');
    await changePassword(current, password);
    router.replace({ pathname: '/login', params: { notice: 'Đã đổi mật khẩu. Đăng nhập lại bằng mật khẩu mới.' } });
  });
  return <Section title="Mật khẩu">
    {!open ? <Button title="Đổi mật khẩu" onPress={() => setOpen(true)} style={{ alignSelf: 'flex-start' }} /> : <>
      <Notice message={error} />
      <PasswordField label="Mật khẩu hiện tại" value={current} onChangeText={setCurrent} autoComplete="current-password" textContentType="password" />
      <NewPasswordFields password={password} confirm={confirm} onPassword={setPassword} onConfirm={setConfirm} />
      <Txt kind="small" muted>Đổi xong, mọi máy đang đăng nhập sẽ phải đăng nhập lại.</Txt>
      <Actions><Button kind="primary" title="Lưu mật khẩu mới" busy={busy} onPress={() => void submit()} /><Button title="Hủy" disabled={busy} onPress={() => { setOpen(false); setCurrent(''); setPassword(''); setConfirm(''); }} /></Actions>
      <TextButton title="Quên mật khẩu hiện tại?" onPress={() => router.push('/forgot-password')} />
    </>}
  </Section>;
}

const styles = StyleSheet.create({ avatar: { flexDirection: 'row', alignItems: 'center', gap: 16 } });
