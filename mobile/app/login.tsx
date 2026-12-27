import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AccountPage } from '@/components/account/AccountPage';
import { Actions, Button, Field, Notice, PasswordField, TextButton, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useTask } from '@/hooks/useTask';
import { InputError } from '@/services/api/client';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const { showToast } = useToast();
  const { notice } = useLocalSearchParams<{ notice?: string }>();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { busy, error, run } = useTask();
  const submit = () => run(async () => {
    if (!username.trim() || !password) throw new InputError('Nhập tên đăng nhập và mật khẩu.');
    await login(username, password);
    showToast('Đã đăng nhập.');
    if (router.canGoBack()) router.back(); else router.replace('/');
  });
  return <AccountPage title="Đăng nhập" intro="Tủ sách và chỗ đọc dở sẽ theo bạn sang máy khác.">
    <Notice message={notice} tone="info" /><Notice message={error} />
    <Field label="Tên đăng nhập hoặc email" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username" returnKeyType="next" maxLength={150} />
    <PasswordField label="Mật khẩu" value={password} onChangeText={setPassword} autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={() => void submit()} />
    <Button kind="primary" title="Đăng nhập" busy={busy} onPress={() => void submit()} />
    <Actions><TextButton title="Quên mật khẩu?" onPress={() => router.push('/forgot-password')} /></Actions>
    <Actions><Txt muted>Chưa có tài khoản?</Txt><TextButton title="Tạo tài khoản" onPress={() => router.replace('/register')} /></Actions>
  </AccountPage>;
}
