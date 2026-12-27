import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { usePalette } from '@/theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

export function Notice({ message, onRetry, tone = 'error' }: { message?: string; onRetry?: () => void; tone?: 'error' | 'info' }) {
  const palette = usePalette();
  if (!message) return null;
  const error = tone === 'error';
  return <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.notice, { backgroundColor: error ? palette.accentSoft : palette.groove }]}>
    <Txt style={styles.grow} accent={error}>{message}</Txt>{onRetry && <Button title="Thử lại" onPress={onRetry} />}
  </View>;
}

export function Empty({ icon, title, children }: { icon?: IconName; title: string; children?: ReactNode }) {
  const palette = usePalette();
  return <View style={styles.empty}>{icon && <Icon name={icon} size={30} color={palette.muted} />}<Txt kind="heading" style={styles.center}>{title}</Txt>
    {typeof children === 'string' ? <Txt muted style={styles.center}>{children}</Txt> : children}</View>;
}

export function Loading() {
  const palette = usePalette();
  return <View style={styles.loading}><ActivityIndicator size="large" color={palette.muted} accessibilityLabel="Đang tải" /></View>;
}

const styles = StyleSheet.create({
  notice: { padding: 12, borderRadius: 8, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  grow: { flex: 1, minWidth: 180 },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 36, paddingHorizontal: 16 },
  center: { textAlign: 'center' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
});
