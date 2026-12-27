import { useState } from 'react';
import { useRouter } from 'expo-router';
import { passwordError } from '../../shared/passwordPolicy';
import { AccountPage } from '@/components/account/AccountPage';
import { NewPasswordFields } from '@/components/account/PasswordFields';
import { Actions, Button, Field, Notice, TextButton, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useCountdown } from '@/hooks/useCountdown';
import { useTask } from '@/hooks/useTask';
import { InputError } from '@/services/api/client';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { user, requestPasswordReset, resetPassword } = useAuth();
  const [email, setEmail] = useState(user?.email || '');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [notice, setNotice] = useState('');
  const { busy, error, run, setError } = useTask();
  const { seconds, start, stop } = useCountdown();
  const requested = !!notice;
  const request = () => run(async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new InputError('Nhập email đã dùng khi đăng ký tài khoản.');
    const data = await requestPasswordReset(email);
    setOtp(data.devOtp || '');
    setNotice(data.devOtp ? 'Mã thử nghiệm đã được điền sẵn. Chưa gửi email thật.' : data.message);
    start(60);
  });
  const submit = () => run(async () => {
    if (!/^\d{6}$/.test(otp)) throw new InputError('Nhập mã khôi phục 6 số trong email.');
    const invalid = passwordError(password, confirm);
    if (invalid) throw new InputError(invalid);
    await resetPassword(email, otp, password);
    router.replace({ pathname: '/login', params: { notice: 'Đã đặt lại mật khẩu. Đăng nhập bằng mật khẩu mới.' } });
  });
  const restart = () => { setNotice(''); setOtp(''); setPassword(''); setConfirm(''); setError(''); stop(); };
  return <AccountPage title="Quên mật khẩu" intro={requested ? 'Bước 2 trên 2: tạo mật khẩu mới.' : 'Bước 1 trên 2: nhận mã qua email đã đăng ký.'}>
    <Notice message={error} />
    <Field label="Email đăng ký" value={email} onChangeText={setEmail} editable={!requested} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" maxLength={150} />
    {requested ? <>
      <Notice message={notice} tone="info" />
      <Field label="Mã khôi phục" value={otp} onChangeText={value => setOtp(value.replace(/\D/g, ''))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} />
      <NewPasswordFields password={password} confirm={confirm} onPassword={setPassword} onConfirm={setConfirm} />
      <Txt kind="small" muted>Đặt lại xong, mọi máy đang đăng nhập sẽ phải đăng nhập lại.</Txt>
      <Button kind="primary" title="Đặt lại mật khẩu" busy={busy} onPress={() => void submit()} />
      <Actions><TextButton title={seconds ? `Gửi lại sau ${seconds} giây` : 'Gửi lại mã'} disabled={seconds > 0 || busy} onPress={() => void request()} /><TextButton title="Đổi email" onPress={restart} /></Actions>
    </> : <>
      <Button kind="primary" title="Gửi mã khôi phục" busy={busy} onPress={() => void request()} />
      <Txt kind="small" muted>Mã có hiệu lực trong 5 phút.</Txt>
    </>}
  </AccountPage>;
}
