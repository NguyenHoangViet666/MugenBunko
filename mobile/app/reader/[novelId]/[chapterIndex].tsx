import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RichContent } from '@/components/content/RichContent';
import { ChapterList } from '@/components/novel/ChapterList';
import { ReaderSettingsPanel } from '@/components/reader/ReaderSettingsPanel';
import { useReaderSettings } from '@/components/reader/settings';
import { useCompletion } from '@/components/reader/useCompletion';
import { useReadingPosition } from '@/components/reader/useReadingPosition';
import { Button, Empty, IconButton, Loading, Notice, Screen, Sheet, TextButton, Txt, usePalette } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useResource } from '@/hooks/useResource';
import { getChapter, getNovel, publishedChapters } from '@/services/api/novelService';
import { getNovelProgress, syncReadingProgress } from '@/services/storage/readingProgress';
import { PaletteOverride } from '@/theme';
import type { Chapter, Novel, ReadingProgress } from '@/types';
import { authorName } from '@/utils/novel';

export default function ReaderScreen() {
  const params = useLocalSearchParams<{ novelId: string; chapterIndex: string }>();
  const novelId = Number(params.novelId);
  const index = /^\d+$/.test(params.chapterIndex) ? Number(params.chapterIndex) : 0;
  const { user } = useAuth();
  const router = useRouter();
  const reader = user?.id ?? null;
  const book = useResource(async () => {
    const novel = await getNovel(novelId);
    // Mất mạng giữa chừng thì vẫn mở được, vị trí trên máy sẽ gửi sau.
    await syncReadingProgress(reader, [novel]).catch(() => {});
    return novel;
  }, [novelId, reader]);
  const novel = book.data;
  const summary = novel && publishedChapters(novel)[index];
  const page = useResource(async () => {
    if (!summary) return null;
    const [chapter, saved] = await Promise.all([getChapter(summary.id), getNovelProgress(reader, novelId)]);
    return { chapter, saved: saved?.lastChapterId === chapter.id ? saved : null, completed: saved?.completedChapterIds || [] };
  }, [summary?.id, reader]);
  const error = book.error || page.error;
  if (novel && summary && page.data?.chapter.id === summary.id) {
    const total = publishedChapters(novel).length;
    const { saved, chapter, completed } = page.data;
    const progress: ReadingProgress = {
      novelId, novelTitle: novel.title, novelCover: novel.cover, novelGenre: novel.genre, authorName: authorName(novel),
      lastChapterIndex: index, lastChapterId: chapter.id, lastChapterTitle: chapter.title, totalChapters: total,
      scrollRatio: saved?.scrollRatio || 0, paragraphIndex: saved?.paragraphIndex || 0, paragraphOffset: saved?.paragraphOffset || 0,
      completedChapterIds: completed, updatedAt: new Date().toISOString(),
    };
    return <ChapterPage key={`${chapter.id}-${reader}`} novel={novel} chapter={chapter} index={index} total={total} progress={progress} />;
  }
  if (error) return <Screen title="" error={error} onRefresh={() => void (book.error ? book.reload() : page.reload())} />;
  if (novel && !summary) return <Screen title={novel.title}><Empty icon="book" title="Không có chương này"><Button title="Mở trang truyện" onPress={() => router.replace(`/novel/${novelId}`)} /></Empty></Screen>;
  return <Loading />;
}

function ChapterPage({ novel, chapter, index, total, progress }: { novel: Novel; chapter: Chapter; index: number; total: number; progress: ReadingProgress }) {
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { settings, paper, palette, change } = useReaderSettings();
  const position = useReadingPosition(user?.id ?? null, progress);
  const completed = useCompletion(chapter, position.ratio);
  const [controls, setControls] = useState(true);
  const [panel, setPanel] = useState<'text' | 'contents' | null>(null);
  const last = index >= total - 1;
  const open = (next: number) => { setPanel(null); router.setParams({ chapterIndex: String(next) }); };
  return <PaletteOverride.Provider value={palette}><View style={{ flex: 1, backgroundColor: palette.background }}>
    <ScrollView {...position.scrollProps} showsVerticalScrollIndicator={false} contentContainerStyle={[styles.page, { paddingTop: insets.top + 72, paddingBottom: insets.bottom + 48 }]}>
      {/* Chạm vào trang để ẩn hoặc hiện thanh trên; trình đọc màn hình vẫn đọc từng đoạn. */}
      <Pressable accessible={false} tabIndex={-1} onPress={() => { if (panel) setPanel(null); else setControls(value => !value); }}>
        <Txt muted>{chapter.volume_name}</Txt>
        <Txt kind="title" style={styles.title}>{chapter.title}</Txt>
        <View onLayout={position.onBodyLayout}><RichContent html={chapter.content || ''} size={settings.size} spacing={settings.spacing} serif={settings.serif} onBlockLayout={position.onBlockLayout} /></View>
      </Pressable>
      <View style={[styles.end, { borderTopColor: palette.border }]}>
        {completed && <Notice tone="info" message="Đã ghi nhận bạn đọc xong chương này." />}
        {last ? <><Txt muted style={styles.center}>Bạn đã đọc đến chương mới nhất.</Txt><Button kind="primary" title="Về trang truyện để đánh giá" onPress={() => router.replace(`/novel/${novel.id}`)} /></>
          : <Button kind="primary" title="Chương sau" onPress={() => open(index + 1)} />}
        {index > 0 && <Button title="Chương trước" onPress={() => open(index - 1)} />}
        {!user && <View style={styles.guest}><Txt muted>Muốn đọc tiếp trên máy khác?</Txt><TextButton title="Đăng nhập" onPress={() => router.push('/login')} /></View>}
      </View>
    </ScrollView>
    {controls && <View style={[styles.bar, { paddingTop: insets.top, backgroundColor: palette.card, borderBottomColor: palette.border }]}>
      <IconButton icon="back" label="Quay lại" onPress={() => router.canGoBack() ? router.back() : router.replace(`/novel/${novel.id}`)} />
      <View style={styles.names}><Txt kind="strong" lines={1}>{novel.title}</Txt><Txt kind="small" muted lines={1}>{`Chương ${index + 1} trên ${total}`}</Txt></View>
      <IconButton icon="list" label="Mục lục" onPress={() => setPanel('contents')} />
      <IconButton icon="text" label="Tùy chỉnh trang đọc" active={panel === 'text'} onPress={() => setPanel(value => value === 'text' ? null : 'text')} />
    </View>}
    {controls && panel === 'text' && <ReaderSettingsPanel settings={settings} paper={paper} onChange={change} />}
    <Sheet title="Mục lục" visible={panel === 'contents'} onClose={() => setPanel(null)}><ChapterList novel={novel} currentId={chapter.id} completedIds={progress.completedChapterIds} onOpen={open} /></Sheet>
  </View></PaletteOverride.Provider>;
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 700, alignSelf: 'center', paddingHorizontal: 20 },
  title: { marginTop: 4, marginBottom: 24 },
  end: { gap: 10, marginTop: 24, paddingTop: 24, borderTopWidth: 1 },
  center: { textAlign: 'center' },
  guest: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 8, paddingTop: 8 },
  bar: { position: 'absolute', left: 0, right: 0, top: 0, minHeight: 56, paddingHorizontal: 6, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
  names: { flex: 1 },
});
