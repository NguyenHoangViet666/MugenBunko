import { Children, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { usePalette } from '@/theme';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

/** Danh sách ngăn bằng đường kẻ mảnh. */
export function List({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return <View>{Children.toArray(children).map((child, index) => <View key={index} style={[styles.item, index > 0 && { borderTopWidth: 1, borderTopColor: palette.border }]}>{child}</View>)}</View>;
}

export function MenuRow({ icon, title, detail, badge, onPress, danger }: { icon: IconName; title: string; detail?: string; badge?: number; onPress: () => void; danger?: boolean }) {
  const palette = usePalette();
  const color = danger ? palette.accent : palette.text;
  return <Pressable accessibilityRole="button" accessibilityLabel={badge ? `${title}, ${badge} mục mới` : title} onPress={onPress} style={({ pressed }) => [styles.menu, { opacity: pressed ? 0.6 : 1 }]}>
    <Icon name={icon} color={color} />
    <View style={styles.grow}><Txt style={{ color }}>{title}</Txt>{!!detail && <Txt kind="small" muted>{detail}</Txt>}</View>
    {!!badge && <View style={[styles.badge, { backgroundColor: palette.accentSoft }]}><Txt kind="small" accent>{badge > 99 ? '99+' : badge}</Txt></View>}
    {!danger && <Icon name="right" size={18} color={palette.muted} />}
  </Pressable>;
}

export function Card({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>{children}</View>;
}

/** Vài thông tin ngắn trên một dòng, cách nhau bằng khoảng trống. */
export function Facts({ items, center }: { items: Array<string | false | null | undefined>; center?: boolean }) {
  return <View style={[styles.facts, center && { justifyContent: 'center' }]}>{items.filter(Boolean).map(item => <Txt key={String(item)} kind="small" muted>{item}</Txt>)}</View>;
}

const styles = StyleSheet.create({
  item: { paddingVertical: 12 },
  menu: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 14 },
  grow: { flex: 1 },
  badge: { minWidth: 26, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 13, alignItems: 'center' },
  card: { borderWidth: 1, borderRadius: 10, padding: 14, gap: 10 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 2 },
});
