import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { usePalette } from '@/theme';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

interface ButtonProps {
  title: string;
  onPress: () => void;
  /** Mỗi màn hình chỉ nên có một nút primary. */
  kind?: 'primary' | 'outline' | 'danger';
  icon?: IconName;
  filled?: boolean;
  disabled?: boolean;
  busy?: boolean;
  /** Nhãn đọc thành tiếng khi chữ trên nút chưa nói đủ nó tác động lên cái gì. */
  label?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({ title, onPress, kind = 'outline', icon, filled, disabled, busy, label, style }: ButtonProps) {
  const palette = usePalette();
  const color = kind === 'primary' ? palette.card : kind === 'danger' ? palette.accent : palette.text;
  const off = disabled || busy;
  return <Pressable accessibilityRole="button" accessibilityLabel={label || title} accessibilityState={{ disabled: !!off, busy: !!busy }} disabled={off} onPress={onPress}
    style={({ pressed }) => [styles.button, { borderColor: kind === 'primary' ? palette.text : palette.border, backgroundColor: kind === 'primary' ? palette.text : 'transparent', opacity: off ? 0.45 : pressed ? 0.7 : 1 }, style]}>
    {busy ? <ActivityIndicator size="small" color={color} /> : icon && <Icon name={icon} filled={filled} size={17} color={color} />}
    <Txt kind="strong" style={[styles.title, { color }]}>{title}</Txt>
  </Pressable>;
}

export function IconButton({ icon, label, onPress, filled, active, disabled }: { icon: IconName; label: string; onPress: () => void; filled?: boolean; active?: boolean; disabled?: boolean }) {
  const palette = usePalette();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, selected: active }} disabled={disabled} onPress={onPress} hitSlop={4}
    style={({ pressed }) => [styles.icon, { opacity: disabled ? 0.4 : pressed ? 0.5 : 1 }]}>
    <Icon name={icon} size={22} filled={filled} color={active ? palette.accent : palette.text} />
  </Pressable>;
}

/** Hành động phụ dạng chữ, dùng trong câu hoặc cạnh tiêu đề. */
export function TextButton({ title, onPress, label, disabled, danger }: { title: string; onPress: () => void; label?: string; disabled?: boolean; danger?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label || title} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} hitSlop={6}
    style={({ pressed }) => [styles.text, { opacity: disabled ? 0.45 : pressed ? 0.6 : 1 }]}>
    <Txt accent={danger} style={styles.underlined}>{title}</Txt>
  </Pressable>;
}

/** Hàng nút tự xuống dòng khi hết chỗ. */
export function Actions({ children }: { children: React.ReactNode }) {
  return <View style={styles.actions}>{children}</View>;
}

const styles = StyleSheet.create({
  button: { minHeight: 44, paddingVertical: 9, paddingHorizontal: 16, borderWidth: 1, borderRadius: 8, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  title: { textAlign: 'center', flexShrink: 1 },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  text: { minHeight: 36, justifyContent: 'center' },
  underlined: { textDecorationLine: 'underline' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
});
