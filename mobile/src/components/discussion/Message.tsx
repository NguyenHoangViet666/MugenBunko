import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { timeAgo } from '../../../../shared/timeAgo';
import { Avatar, Txt } from '@/components/ui';

interface MessageProps { username?: string; name?: string; seed?: string | null; time: string; children: ReactNode; actions?: ReactNode; extra?: ReactNode }

/** Một lời bình: người viết (bấm để mở hồ sơ), thời gian, nội dung và các hành động. */
export function Message({ username, name, seed, time, children, actions, extra }: MessageProps) {
  const router = useRouter();
  return <View style={styles.message}>
    <Pressable accessibilityRole="link" accessibilityLabel={`Hồ sơ ${name || username}`} disabled={!username} onPress={() => router.push(`/user/${encodeURIComponent(username!)}`)} style={styles.head}>
      <Avatar seed={seed || username} name={name || username} size={32} /><Txt kind="strong" lines={1} style={{ flexShrink: 1 }}>{name || username || 'Người dùng'}</Txt><Txt kind="small" muted>{timeAgo(time)}</Txt>
    </Pressable>
    {extra}
    {typeof children === 'string' ? <Txt selectable>{children}</Txt> : children}
    {actions && <View style={styles.actions}>{actions}</View>}
  </View>;
}

const styles = StyleSheet.create({
  message: { gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36 },
  actions: { flexDirection: 'row', gap: 18 },
});
