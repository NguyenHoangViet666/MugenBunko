import { StyleSheet, View } from 'react-native';
import { calculateUserLevel, getTierName } from '../../../../shared/levels';
import { Txt, usePalette } from '@/components/ui';

export function ReaderLevel({ xp }: { xp: number }) {
  const palette = usePalette();
  const level = calculateUserLevel(xp);
  const left = level.nextTierXpNeeded - level.currentXpInTier;
  return <View style={{ gap: 6 }}>
    <View style={styles.line}><Txt kind="strong">{`Cấp ${level.tierName}`}</Txt><Txt kind="small" muted>{`${(Number(xp) || 0).toLocaleString('vi-VN')} XP`}</Txt></View>
    <View style={[styles.track, { backgroundColor: palette.border }]}><View style={[styles.track, { width: `${level.progressPercentage}%`, backgroundColor: palette.accent }]} /></View>
    <Txt kind="small" muted>{level.nextTierXpNeeded ? `Còn ${left.toLocaleString('vi-VN')} XP nữa là lên cấp ${getTierName(level.level + 1)}` : 'Đã ở cấp cao nhất'}</Txt>
  </View>;
}

const styles = StyleSheet.create({ line: { flexDirection: 'row', justifyContent: 'space-between' }, track: { height: 5, borderRadius: 3 } });
