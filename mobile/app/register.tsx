import { useState } from 'react';
import { useRouter } from 'expo-router';
import { passwordError } from '../../shared/passwordPolicy';
import { AccountPage } from '@/components/account/AccountPage';
import { NewPasswordFields } from '@/components/account/PasswordFields';
import { Actions, Button, Field, Notice, TextButton, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useCountdown } from '@/hooks/useCountdown';
import { useTask } from '@/hooks/useTask';
import { InputError } from '@/services/api/client';

export default function RegisterScreen() {
  const router = useRouter();
  const { register, sendRegistrationOtp } = useAuth();
  const { showToast } = useToast();
  const [fields, setFields] = useState({ username: '', displayname: '', email: '', password: '', confirm: '', otp: '' });
  const [notice, setNotice] = useState('');
  const { busy, error, run } = useTask();
  const { seconds, start } = useCountdown();
  const set = (name: keyof typeof fields) => (value: string) => setFields(current => ({ ...current, [name]: value }));
  const requestCode = () => run(async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) throw new InputError('Nhập một địa chỉ email hợp lệ.');
    const devOtp = await sendRegistrationOtp(fields.email);
    start(60);
    if (devOtp) set('otp')(devOtp);
    setNotice(devOtp ? 'Mã thử nghiệm đã được điền sẵn. Chưa gửi email thật.' : 'Đã gửi mã tới email của bạn. Mã có hiệu lực trong 5 phút.');
  });
  const submit = () => run(async () => {
    if (!/^[a-z0-9_]{3,50}$/.test(fields.username.trim().toLowerCase())) throw new InputError('Tên đăng nhập gồm 3 đến 50 chữ không dấu, chữ số hoặc dấu gạch dưới.');
    if (!fields.displayname.trim()) throw new InputError('Nhập tên hiển thị.');
    const invalid = passwordError(fields.password, fields.confirm);
    if (invalid) throw new InputError(invalid);
    if (!/^\d{6}$/.test(fields.otp)) throw new InputError('Nhập mã 6 số trong email.');
    await register(fields);
    showToast('Đã tạo tài khoản. Chào mừng bạn đến MugenBunko.');
    if (router.canGoBack()) router.back(); else router.replace('/');
  });
  return <AccountPage title="Tạo tài khoản" intro="Lưu tủ sách, bình luận và đọc tiếp trên mọi máy.">
    <Notice message={error} />
    <Field label="Tên đăng nhập" hint="Không đổi được sau này. Người khác thấy tên này sau dấu @." value={fields.username} onChangeText={set('username')} autoCapitalize="none" autoCorrect={false} autoComplete="username-new" maxLength={50} />
    <Field label="Tên hiển thị" value={fields.displayname} onChangeText={set('displayname')} autoComplete="name" maxLength={100} />
    <NewPasswordFields label="Mật khẩu" password={fields.password} confirm={fields.confirm} onPassword={set('password')} onConfirm={set('confirm')} />
    <Field label="Email" value={fields.email} onChangeText={set('email')} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" maxLength={150} />
    <Button title={seconds ? `Gửi lại sau ${seconds} giây` : notice ? 'Gửi lại mã' : 'Gửi mã xác nhận'} disabled={seconds > 0 || busy} onPress={() => void requestCode()} />
    <Notice message={notice} tone="info" />
    <Field label="Mã xác nhận" value={fields.otp} onChangeText={value => set('otp')(value.replace(/\D/g, ''))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} />
    <Button kind="primary" title="Tạo tài khoản" busy={busy} onPress={() => void submit()} />
    <Actions><Txt muted>Đã có tài khoản?</Txt><TextButton title="Đăng nhập" onPress={() => router.replace('/login')} /></Actions>
  </AccountPage>;
}
