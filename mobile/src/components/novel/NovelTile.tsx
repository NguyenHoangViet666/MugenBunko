import { useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { errorMessage } from '@/services/api/client';
import { usePalette } from '@/theme';
import type { Novel } from '@/types';
import { authorName, averageStars, readCount } from '@/utils/novel';
import { Icon, Txt } from '@/components/ui';
import { BunkoCover } from './BunkoCover';

const GAP = 14;
/** Số cột và bề rộng bìa theo khung chứa: hai cột trên điện thoại, thêm cột trên máy bảng. */
export function useGrid() {
  const [space, setSpace] = useState(0);
  const columns = Math.max(2, Math.floor((space + GAP) / (160 + GAP)));
  return { columns, width: space ? Math.floor((space - GAP * (columns - 1)) / columns) : 0, onLayout: (event: LayoutChangeEvent) => setSpace(event.nativeEvent.layout.width) };
}

export function NovelGrid({ novels }: { novels: Novel[] }) {
  const { width, onLayout } = useGrid();
  return <View onLayout={onLayout} style={gridStyles.grid}>{width > 0 && novels.map(novel => <NovelTile key={novel.id} novel={novel} width={width} />)}</View>;
}

export function NovelTile({ novel, width }: { novel: Novel; width: number }) {
  const router = useRouter();
  const stars = averageStars(novel);
  return <View style={{ width }}>
    <Pressable accessibilityRole="link" accessibilityLabel={`${novel.title}, tác giả ${authorName(novel)}`} onPress={() => router.push(`/novel/${novel.id}`)} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
      {/* Nút lưu nằm đúng chỗ ấn kanji. */}
      <BunkoCover novel={novel} width={width} hideSeal />
      <Txt kind="strong" lines={2} style={styles.title}>{novel.title}</Txt>
      <Txt kind="small" muted lines={1}>{authorName(novel)}</Txt>
      <View style={styles.meta}>{stars && <Stars value={stars} />}<Txt kind="small" muted>{readCount(novel)}</Txt></View>
    </Pressable>
    <View style={styles.save}><SaveButton novel={novel} /></View>
  </View>;
}

export function Stars({ value }: { value: string }) {
  return <View accessible accessibilityLabel={`${value} trên 5 sao`} style={styles.stars}><Icon name="star" size={13} filled color="#c68a1d" /><Txt kind="small">{value}</Txt></View>;
}

function SaveButton({ novel }: { novel: Novel }) {
  const { user, toggleBookmark } = useAuth();
  const { showToast } = useToast();
  const palette = usePalette();
  const saved = !!user?.bookmarks.includes(novel.id);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${saved ? 'Bỏ khỏi' : 'Lưu vào'} tủ sách: ${novel.title}`} accessibilityState={{ selected: saved }} hitSlop={6}
    onPress={() => void toggleBookmark(novel.id).catch(error => showToast(errorMessage(error)))} style={({ pressed }) => [styles.saveButton, { backgroundColor: palette.card, opacity: pressed ? 0.7 : 1 }]}>
    <Icon name="bookmark" size={16} filled={saved} color={saved ? palette.accent : palette.text} />
  </Pressable>;
}

export const gridStyles = StyleSheet.create({ grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: 22 }, row: { gap: GAP }, rows: { gap: 22 } });
const styles = StyleSheet.create({
  title: { marginTop: 8 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10 },
  stars: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  save: { position: 'absolute', right: 8, top: 8 },
  saveButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
