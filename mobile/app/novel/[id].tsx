import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { timeAgo } from '../../../shared/timeAgo';
import { BunkoCover } from '@/components/novel/BunkoCover';
import { ChapterList } from '@/components/novel/ChapterList';
import { Comments } from '@/components/novel/Comments';
import { NovelRow } from '@/components/novel/NovelRow';
import { Stars } from '@/components/novel/NovelTile';
import { Reviews } from '@/components/novel/Reviews';
import { Actions, Avatar, Button, Card, Facts, List, Screen, Section, TextButton, Txt, usePalette } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useResource } from '@/hooks/useResource';
import api, { errorMessage } from '@/services/api/client';
import { getNovel, publishedChapters, searchCatalog } from '@/services/api/novelService';
import { getNovelProgress, syncReadingProgress } from '@/services/storage/readingProgress';
import { fonts } from '@/theme';
import type { Announcement, Comment, Novel, Review } from '@/types';
import { authorName, averageStars, novelLength, readCount } from '@/utils/novel';
import { shareLink } from '@/utils/share';

export default function NovelScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { user } = useAuth();
  const router = useRouter();
  const reader = user?.id ?? null;
  const novel = useResource(async () => {
    const data = await getNovel(id);
    await syncReadingProgress(reader, [data]).catch(() => {});
    return { novel: data, progress: await getNovelProgress(reader, id) };
  }, [id, reader]);
  // Phần dưới trang tải riêng: chậm hay lỗi cũng không chặn mục lục.
  const talk = useResource(async () => {
    const [reviews, comments, announcements] = await Promise.all([api.get<Review[]>(`/reviews/${id}`), api.get<Comment[]>(`/comments/${id}`), api.get<Announcement[]>('/announcements').catch(() => ({ data: [] }))]);
    return { reviews: reviews.data, comments: comments.data, announcements: announcements.data.filter(item => item.novel_id === id) };
  }, [id, reader]);
  const reload = () => Promise.all([novel.reload(), talk.reload()]);
  const { data } = novel;
  if (!data) return <Screen title="" loading={novel.loading} error={novel.error} onRefresh={() => void reload()} />;
  const chapters = publishedChapters(data.novel);
  const completed = data.progress?.completedChapterIds || [];
  const nextChapter = Math.max(0, chapters.findIndex(chapter => !completed.includes(chapter.id)));
  return <Screen title="" loading={novel.loading} error={novel.error} onRefresh={() => void reload()}>
    <NovelHead novel={data.novel} chapters={chapters.length} resume={data.progress ? data.progress.lastChapterIndex : null} />
    <Section title={`Mục lục (${chapters.length} chương)`}><ChapterList novel={data.novel} currentId={data.progress?.lastChapterId} completedIds={completed} onOpen={index => router.push(`/reader/${id}/${index}`)} /></Section>
    {!!talk.data?.announcements.length && <Section title="Tin từ tác giả"><List>{talk.data.announcements.slice(0, 3).map(item => <View key={item.id}><Txt>{item.text}</Txt><Txt kind="small" muted>{timeAgo(item.created_at)}</Txt></View>)}</List></Section>}
    {talk.error ? <Txt muted>{talk.error}</Txt> : talk.data && <>
      <Reviews novel={data.novel} reviews={talk.data.reviews} completed={completed.length} nextChapter={nextChapter} onPosted={reload} />
      <Comments novelId={id} comments={talk.data.comments} onPosted={talk.reload} />
    </>}
    <Related novel={data.novel} />
  </Screen>;
}

function NovelHead({ novel, chapters, resume }: { novel: Novel; chapters: number; resume: number | null }) {
  const router = useRouter();
  const palette = usePalette();
  const { user, toggleBookmark } = useAuth();
  const { showToast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const stars = averageStars(novel);
  const saved = !!user?.bookmarks.includes(novel.id);
  const summary = novel.summary || 'Tác giả chưa viết phần giới thiệu.';
  const attempt = (action: Promise<unknown>) => void action.catch(error => showToast(errorMessage(error)));
  const read = (index: number) => router.push(`/reader/${novel.id}/${index}`);
  return <View style={styles.head}>
    <View style={styles.cover}><BunkoCover novel={novel} width={176} decorative={false} /></View>
    <Txt kind="display">{novel.title}</Txt>
    <View style={styles.facts}><Facts items={[novelLength(novel), readCount(novel), `${novel.bookmarksCount || 0} lượt lưu`]} />{stars && <Stars value={stars} />}</View>
    <Txt lines={expanded ? undefined : 5} style={{ fontFamily: fonts.serif, fontSize: 16, lineHeight: 27 }}>{summary}</Txt>
    {summary.length > 220 && <TextButton title={expanded ? 'Thu gọn' : 'Đọc hết phần giới thiệu'} onPress={() => setExpanded(value => !value)} />}
    <Button kind="primary" icon="book" title={resume !== null ? `Đọc tiếp chương ${resume + 1}` : chapters ? 'Đọc từ đầu' : 'Chưa có chương'} disabled={!chapters} onPress={() => read(resume ?? 0)} />
    <Actions>
      <Button icon="bookmark" filled={saved} title={saved ? 'Đã lưu' : 'Lưu vào tủ sách'} label={saved ? 'Bỏ khỏi tủ sách' : 'Lưu vào tủ sách'} onPress={() => attempt(toggleBookmark(novel.id))} />
      <Button icon="share" title="Chia sẻ" onPress={() => attempt(shareLink(novel.title, `/novel/${novel.id}`).then(message => { if (message) showToast(message); }))} />
      {!!resume && <Button title="Đọc từ đầu" onPress={() => read(0)} />}
    </Actions>
    {!!novel.tags?.length && <Actions>{novel.tags.map(tag => <Pressable key={tag} accessibilityRole="link" accessibilityLabel={`Tìm truyện có thẻ ${tag}`} onPress={() => router.push({ pathname: '/explore', params: { q: tag } })} style={({ pressed }) => [styles.tag, { backgroundColor: palette.groove, opacity: pressed ? 0.6 : 1 }]}><Txt kind="small">{tag}</Txt></Pressable>)}</Actions>}
    <Pressable accessibilityRole="link" accessibilityLabel={`Hồ sơ tác giả ${authorName(novel)}`} disabled={!novel.authorId} onPress={() => router.push(`/user/${encodeURIComponent(novel.authorId!)}`)} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <Card><View style={styles.author}><Avatar seed={novel.authorAvatarSeed || novel.authorId} name={authorName(novel)} size={44} /><View style={{ flex: 1 }}><Txt kind="strong">{authorName(novel)}</Txt><Txt kind="small" muted lines={2}>{novel.authorBio || 'Tác giả'}</Txt></View></View></Card>
    </Pressable>
  </View>;
}

function Related({ novel }: { novel: Novel }) {
  const router = useRouter();
  const genre = (novel.genre || '').split(',')[0].trim();
  const { data } = useResource(async () => genre ? (await searchCatalog({ genre, limit: 5 })).novels.filter(item => item.id !== novel.id).slice(0, 4) : [], [novel.id, genre]);
  if (!data?.length) return null;
  return <Section title={`Cùng thể loại ${genre}`}><List>{data.map(item => <NovelRow key={item.id} novel={item} title={item.title} lines={[authorName(item), novelLength(item)]} onPress={() => router.push(`/novel/${item.id}`)} />)}</List></Section>;
}

const styles = StyleSheet.create({
  head: { gap: 12 },
  cover: { alignItems: 'center', paddingBottom: 8 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, alignItems: 'center' },
  tag: { minHeight: 34, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 4 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
