import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { CoverNovel } from '../../../../shared/bunko';
import { usePalette } from '@/theme';
import { Txt } from '@/components/ui';
import { BunkoCover } from './BunkoCover';

interface NovelRowProps {
  novel: CoverNovel;
  title: string;
  lines?: Array<string | false | null | undefined>;
  rank?: number;
  /** Phần đã đọc, từ 0 đến 1. */
  progress?: number;
  onPress: () => void;
  children?: ReactNode;
}

/** Một dòng truyện: bìa nhỏ, tên và vài dòng phụ. `children` nằm ngoài vùng bấm mở truyện. */
export function NovelRow({ novel, title, lines = [], rank, progress, onPress, children }: NovelRowProps) {
  const palette = usePalette();
  const details = lines.filter(Boolean);
  return <View style={styles.row}>
    <Pressable accessibilityRole="link" accessibilityLabel={[rank && `Hạng ${rank}`, title, ...details].filter(Boolean).join(', ')} onPress={onPress} style={({ pressed }) => [styles.link, { opacity: pressed ? 0.65 : 1 }]}>
      {!!rank && <Txt kind="heading" muted={rank > 1} accent={rank === 1} style={styles.rank}>{rank}</Txt>}
      <BunkoCover novel={novel} width={rank ? 42 : 54} />
      <View style={styles.text}>
        <Txt kind="strong" lines={2}>{title}</Txt>
        {details.map(line => <Txt key={String(line)} kind="small" muted lines={1}>{line}</Txt>)}
        {progress !== undefined && <View style={[styles.track, { backgroundColor: palette.border }]}><View style={[styles.fill, { width: `${Math.round(progress * 100)}%`, backgroundColor: palette.accent }]} /></View>}
      </View>
    </Pressable>
    {children}
  </View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  link: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  rank: { width: 22, textAlign: 'center' },
  text: { flex: 1, gap: 2 },
  track: { height: 3, borderRadius: 2, marginTop: 6 },
  fill: { height: 3, borderRadius: 2 },
});
