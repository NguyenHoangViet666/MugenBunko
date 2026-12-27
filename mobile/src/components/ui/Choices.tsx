import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { usePalette } from '@/theme';
import { Icon } from './Icon';
import { Txt } from './Txt';

export type Option<T extends string> = readonly [id: T, name: string];
interface ChoiceProps<T extends string> { label: string; options: readonly Option<T>[]; value: T; onChange: (value: T) => void; disabled?: boolean }

/** Chọn một trong vài mục, đứng trên một rãnh. Dài quá thì cuộn ngang. */
export function Segmented<T extends string>({ label, options, value, onChange }: ChoiceProps<T>) {
  const palette = usePalette();
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel={label} style={styles.scroll} contentContainerStyle={[styles.groove, { backgroundColor: palette.groove }]}>
    {options.map(([id, name]) => <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: id === value }} aria-selected={id === value} onPress={() => onChange(id)}
      style={[styles.segment, id === value && { backgroundColor: palette.card }]}>
      <Txt kind={id === value ? 'strong' : 'body'} muted={id !== value}>{name}</Txt>
    </Pressable>)}
  </ScrollView>;
}

/** Chọn một mục trong biểu mẫu, các mục tự xuống dòng. */
export function Choices<T extends string>({ label, options, value, onChange, disabled }: ChoiceProps<T>) {
  const palette = usePalette();
  return <View style={{ gap: 6 }}>
    <Txt kind="small">{label}</Txt>
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.wrap}>
      {options.map(([id, name]) => <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: id === value, disabled }} aria-checked={id === value} disabled={disabled} onPress={() => onChange(id)}
        style={[styles.chip, { borderColor: id === value ? palette.text : palette.border, backgroundColor: id === value ? palette.card : 'transparent' }]}>
        <Txt kind={id === value ? 'strong' : 'body'} muted={id !== value}>{name}</Txt>
      </Pressable>)}
    </View>
  </View>;
}

/** Chọn nhiều mục trong một danh sách nhãn. */
export function Chips({ label, options, value, onChange }: { label: string; options: string[]; value: string[]; onChange: (value: string[]) => void }) {
  const palette = usePalette();
  return <View style={{ gap: 6 }}>
    <Txt kind="small">{label}</Txt>
    <View accessibilityLabel={label} style={styles.wrap}>{options.map(name => {
      const on = value.includes(name);
      return <Pressable key={name} accessibilityRole="checkbox" accessibilityLabel={name} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(on ? value.filter(item => item !== name) : [...value, name])}
        style={[styles.chip, { borderColor: on ? palette.text : palette.border, backgroundColor: on ? palette.text : 'transparent' }]}>
        <Txt kind={on ? 'strong' : 'body'} style={{ color: on ? palette.card : palette.muted }}>{name}</Txt>
      </Pressable>;
    })}</View>
  </View>;
}

export function Check({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) {
  const palette = usePalette();
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked, disabled }} aria-checked={checked} accessibilityLabel={label} disabled={disabled} onPress={() => onChange(!checked)}
    style={({ pressed }) => [styles.check, { opacity: disabled ? 0.45 : pressed ? 0.7 : 1 }]}>
    <View style={[styles.box, { borderColor: checked ? palette.text : palette.muted, backgroundColor: checked ? palette.text : 'transparent' }]}>{checked && <Icon name="check" size={14} color={palette.card} />}</View>
    <Txt style={{ flexShrink: 1 }}>{label}</Txt>
  </Pressable>;
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  groove: { padding: 4, gap: 4, borderRadius: 8 },
  segment: { minHeight: 40, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 6 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 40, paddingHorizontal: 14, justifyContent: 'center', borderWidth: 1, borderRadius: 8 },
  check: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: { width: 22, height: 22, borderWidth: 1.5, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
});
