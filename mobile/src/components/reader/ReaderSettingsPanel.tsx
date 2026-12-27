import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Choices, IconButton, Txt, usePalette } from '@/components/ui';
import type { Paper, ReaderSettings } from './settings';

const paperNames = [['washi', 'Washi'], ['sepia', 'Sepia'], ['charcoal', 'Tối']] as const;
const faces = [['serif', 'Có chân'], ['sans', 'Không chân']] as const;

export function ReaderSettingsPanel({ settings, paper, onChange }: { settings: ReaderSettings; paper: Paper; onChange: (next: Partial<ReaderSettings>) => void }) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  return <View style={[styles.panel, { backgroundColor: palette.card, borderTopColor: palette.border, paddingBottom: Math.max(16, insets.bottom) }]}>
    <Stepper name="Cỡ chữ" value={String(settings.size)} onLess={() => onChange({ size: Math.max(14, settings.size - 1) })} onMore={() => onChange({ size: Math.min(30, settings.size + 1) })} />
    <Stepper name="Giãn dòng" value={settings.spacing.toFixed(2).replace('.', ',')} onLess={() => onChange({ spacing: Math.max(1.25, settings.spacing - 0.25) })} onMore={() => onChange({ spacing: Math.min(2.5, settings.spacing + 0.25) })} />
    <Choices label="Màu giấy" options={paperNames} value={paper} onChange={next => onChange({ paper: next })} />
    <Choices label="Kiểu chữ" options={faces} value={settings.serif ? 'serif' : 'sans'} onChange={face => onChange({ serif: face === 'serif' })} />
  </View>;
}

function Stepper({ name, value, onLess, onMore }: { name: string; value: string; onLess: () => void; onMore: () => void }) {
  return <View style={styles.stepper}><Txt style={{ flex: 1 }}>{name}</Txt><IconButton icon="minus" label={`Giảm ${name.toLocaleLowerCase('vi')}`} onPress={onLess} /><Txt kind="strong" style={styles.value}>{value}</Txt><IconButton icon="plus" label={`Tăng ${name.toLocaleLowerCase('vi')}`} onPress={onMore} /></View>;
}

const styles = StyleSheet.create({
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1, padding: 16, gap: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  value: { width: 48, textAlign: 'center' },
});
