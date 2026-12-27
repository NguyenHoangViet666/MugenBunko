import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Empty, Screen, Txt, type IconName } from '@/components/ui';
import { fonts } from '@/theme';

/** Khung chung của đăng nhập, đăng ký và quên mật khẩu. */
export function AccountPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return <Screen title="">
    <View style={styles.head}><Txt style={styles.logo} aria-hidden>無限文庫</Txt><Txt kind="display">{title}</Txt><Txt muted>{intro}</Txt></View>
    {children}
  </Screen>;
}

/** Chỗ cần tài khoản: nói rõ đăng nhập để làm gì, kèm hai lối vào. */
export function SignInPrompt({ title, children, icon = 'lock' }: { title: string; children: string; icon?: IconName }) {
  const router = useRouter();
  return <Empty icon={icon} title={title}><Txt muted style={{ textAlign: 'center' }}>{children}</Txt>
    <View style={styles.actions}><Button kind="primary" title="Đăng nhập" onPress={() => router.push('/login')} /><Button title="Tạo tài khoản" onPress={() => router.push('/register')} /></View></Empty>;
}

const styles = StyleSheet.create({
  head: { gap: 6, paddingBottom: 8 },
  logo: { fontFamily: fonts.kanji, fontSize: 18, lineHeight: 26, letterSpacing: 3 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', paddingTop: 6 },
});
