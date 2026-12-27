import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { COVER_INK, genreStyle } from '../../../../shared/bunko';
import { BunkoCover, COVER_RATIO } from '@/components/novel/BunkoCover';
import { Stars } from '@/components/novel/NovelTile';
import { Button, Facts, Txt } from '@/components/ui';
import { fonts, usePalette } from '@/theme';
import type { Novel } from '@/types';
import { authorName, averageStars, novelLength } from '@/utils/novel';

const SPINE = 34;
const GAP = 3;
const mainGenre = (novel: Novel) => (novel.genre || '').split(',')[0].trim();

/** Kệ sách đầu trang: một cuốn quay bìa ra, các cuốn khác quay gáy. Bấm gáy để rút cuốn đó. */
export function HeroShelf({ novels }: { novels: Novel[] }) {
  const palette = usePalette();
  const router = useRouter();
  const { width: screen } = useWindowDimensions();
  const [open, setOpen] = useState(0);
  const active = novels[Math.min(open, novels.length - 1)];
  const cover = Math.min(170, Math.min(screen, 720) - 32 - (novels.length - 1) * (SPINE + GAP));
  const height = Math.round(cover * COVER_RATIO);
  const stars = averageStars(active);
  return <View style={[styles.hero, { backgroundColor: palette.groove }]}>
    <View style={[styles.shelf, { height }]}>
      {novels.map((novel, index) => novel === active
        ? <Pressable key={novel.id} accessibilityRole="link" accessibilityLabel={`Mở truyện ${novel.title}`} onPress={() => router.push(`/novel/${novel.id}`)}><BunkoCover novel={novel} width={cover} /></Pressable>
        : <Pressable key={novel.id} accessibilityRole="button" accessibilityLabel={`Rút cuốn ${novel.title}`} onPress={() => setOpen(index)} style={({ pressed }) => [styles.spine, { height, backgroundColor: genreStyle(mainGenre(novel)).bg, opacity: pressed ? 0.8 : 1 }]}>
          <View style={styles.spineTitle}><View style={{ width: height - 52, transform: [{ rotate: '90deg' }] }}><Txt kind="small" lines={1} allowFontScaling={false} style={styles.spineText}>{novel.title}</Txt></View></View>
          <Txt allowFontScaling={false} style={styles.spineKanji}>{genreStyle(mainGenre(novel)).kanji}</Txt>
        </Pressable>)}
    </View>
    <View style={styles.board} />
    <View style={styles.info}>
      <Txt kind="title" lines={2}>{active.title}</Txt>
      <View style={styles.facts}><Facts items={[authorName(active), mainGenre(active), novelLength(active)]} />{stars && <Stars value={stars} />}</View>
      {!!active.summary && <Txt lines={3} style={{ fontFamily: fonts.serif }}>{active.summary}</Txt>}
      <Button kind="primary" title="Xem truyện" label={`Xem truyện ${active.title}`} onPress={() => router.push(`/novel/${active.id}`)} style={{ alignSelf: 'flex-start' }} />
    </View>
  </View>;
}

const styles = StyleSheet.create({
  // Kéo ra hai mép màn hình, bù phần đệm của trang.
  hero: { marginHorizontal: -16, paddingTop: 20 },
  shelf: { flexDirection: 'row', justifyContent: 'center', gap: GAP, alignItems: 'flex-end' },
  spine: { width: SPINE, borderRadius: 2, alignItems: 'center', paddingVertical: 8, borderLeftWidth: 1, borderRightWidth: 2, borderLeftColor: 'rgba(255,255,255,.12)', borderRightColor: 'rgba(0,0,0,.25)' },
  spineTitle: { flex: 1, width: SPINE, alignItems: 'center', justifyContent: 'center' },
  spineText: { color: COVER_INK, fontFamily: fonts.serif },
  spineKanji: { color: COVER_INK, fontFamily: fonts.kanji, fontSize: 16, lineHeight: 24 },
  board: { height: 10, backgroundColor: '#8a6239', borderTopWidth: 2, borderTopColor: '#a67a4d' },
  info: { padding: 16, paddingBottom: 22, gap: 8 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14 },
});
