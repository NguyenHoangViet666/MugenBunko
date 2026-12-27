import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { categoryName } from '../../../shared/forum';
import { timeAgo } from '../../../shared/timeAgo';
import { genreStyle } from '../../../shared/bunko';
import { HeroShelf } from '@/components/home/HeroShelf';
import { NovelGrid } from '@/components/novel/NovelTile';
import { NovelRow } from '@/components/novel/NovelRow';
import { Button, Empty, Frame, IconButton, List, Section, Segmented, TextButton, Txt, usePalette } from '@/components/ui';
import { ScrollPage } from '@/components/ui/Screen';
import { useAuth } from '@/context/AuthContext';
import { useResource } from '@/hooks/useResource';
import api from '@/services/api/client';
import { getHome } from '@/services/api/novelService';
import { getReadingList, isFinished, readingRatio } from '@/services/storage/readingProgress';
import { fonts } from '@/theme';
import type { ForumPost, HomeFeed, Novel, SystemEvent } from '@/types';
import { authorName, averageStars, readCount } from '@/utils/novel';

const rankings = [['reads', 'Lượt đọc'], ['stars', 'Điểm'], ['bookmarks', 'Lượt lưu']] as const;
const shelves = [['trending', 'Đọc nhiều'], ['newest', 'Mới đăng'], ['oneshot', 'Truyện ngắn'], ['completed', 'Trọn bộ']] as const;

export default function HomeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const home = useResource(async () => {
    const [feed, posts, events, reading] = await Promise.all([
      getHome(),
      // Diễn đàn và sự kiện chỉ là phần thêm: hỏng thì trang chủ vẫn mở được.
      api.get<ForumPost[]>('/forum/posts', { params: { comments: 'none', limit: 3, page: 1 } }).then(response => response.data).catch(() => []),
      api.get<SystemEvent[]>('/events').then(response => response.data).catch(() => []),
      getReadingList(user?.id ?? null),
    ]);
    return { feed, posts, event: events.find(event => event.status === 'active'), reading: reading.find(item => !isFinished(item)) };
  }, [user?.id]);
  const unread = user?.notifications?.filter(item => !item.read).length || 0;
  const { data } = home;
  return <Frame edges={['top']}>
    <View style={styles.header}>
      <View accessible accessibilityRole="header" accessibilityLabel="MugenBunko" style={{ flex: 1 }}><Txt style={styles.logo}>無限文庫</Txt><Txt kind="small" muted style={styles.name}>MugenBunko</Txt></View>
      <IconButton icon="search" label="Tìm truyện" onPress={() => router.push('/explore')} />
      {user ? <IconButton icon="bell" label={unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'} active={unread > 0} filled={unread > 0} onPress={() => router.push('/updates')} />
        : <Button title="Đăng nhập" onPress={() => router.push('/login')} style={{ marginRight: 10 }} />}
    </View>
    <ScrollPage loading={home.loading && !data} refreshing={home.loading} error={home.error} onRefresh={() => void home.reload()}>
      {data && <>
        {data.event && <EventBar event={data.event} />}
        <FeaturedShelf feed={data.feed} />
        {data.reading && <Section title="Đọc tiếp">
          <NovelRow title={data.reading.novelTitle} lines={[data.reading.lastChapterTitle, `Chương ${data.reading.lastChapterIndex + 1} trên ${data.reading.totalChapters}`]} progress={readingRatio(data.reading)}
            novel={{ id: data.reading.novelId, title: data.reading.novelTitle, cover: data.reading.novelCover, genre: data.reading.novelGenre }}
            onPress={() => router.push(`/reader/${data.reading!.novelId}/${data.reading!.lastChapterIndex}`)} />
        </Section>}
        <NewChapters feed={data.feed} />
        <Ranking feed={data.feed} />
        <Discover feed={data.feed} />
        <Genres feed={data.feed} />
        {data.posts.length > 0 && <Section title="Diễn đàn" action={<TextButton title="Xem tất cả" label="Xem tất cả bài viết" onPress={() => router.push('/community')} />}>
          <List>{data.posts.map(post => <Pressable key={post.id} accessibilityRole="link" onPress={() => router.push(`/post/${post.id}`)} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
            <Txt kind="strong" lines={2}>{post.title}</Txt><Txt kind="small" muted>{`${post.author_displayname || post.author_username}, ${timeAgo(post.created_at)}, ${categoryName(post.category)}`}</Txt>
          </Pressable>)}</List>
        </Section>}
      </>}
    </ScrollPage>
  </Frame>;
}

const pick = (feed: HomeFeed, ids: number[] = []) => ids.map(id => feed.novels.find(novel => novel.id === id)).filter((novel): novel is Novel => !!novel);

function EventBar({ event }: { event: SystemEvent }) {
  const palette = usePalette();
  const router = useRouter();
  return <Pressable accessibilityRole="link" onPress={() => router.push(`/event/${event.id}`)} style={({ pressed }) => [styles.event, { backgroundColor: palette.accentSoft, opacity: pressed ? 0.7 : 1 }]}>
    <Txt accent kind="strong">{event.title}</Txt>{!!event.description && <Txt accent kind="small" lines={2}>{event.description}</Txt>}
  </Pressable>;
}

function FeaturedShelf({ feed }: { feed: HomeFeed }) {
  const novels = useMemo(() => pick(feed, feed.featured).slice(0, 5), [feed]);
  return novels.length ? <HeroShelf novels={novels} /> : <Empty icon="book" title="Thư viện chưa có truyện">Truyện đầu tiên được đăng sẽ hiện ở đây.</Empty>;
}

function NewChapters({ feed }: { feed: HomeFeed }) {
  const router = useRouter();
  const items = feed.recent.slice(0, 6).flatMap(chapter => { const novel = feed.novels.find(item => item.id === chapter.novel_id); return novel ? [{ chapter, novel }] : []; });
  if (!items.length) return null;
  return <Section title="Chương mới"><List>{items.map(({ chapter, novel }) => <NovelRow key={chapter.id} novel={novel} title={chapter.title} lines={[novel.title, timeAgo(chapter.created_at)]}
    onPress={() => router.push(`/reader/${novel.id}/${chapter.publishedIndex ?? 0}`)} />)}</List></Section>;
}

function Ranking({ feed }: { feed: HomeFeed }) {
  const router = useRouter();
  const [kind, setKind] = useState<typeof rankings[number][0]>('reads');
  const novels = pick(feed, feed.rankings[kind]).slice(0, 5);
  const figure = (novel: Novel) => kind === 'reads' ? readCount(novel) : kind === 'stars' ? `${averageStars(novel) || 'Chưa có'} điểm` : `${novel.bookmarksCount || 0} lượt lưu`;
  if (!pick(feed, feed.rankings.reads).length) return null;
  return <Section title="Xếp hạng">
    <Segmented label="Cách xếp hạng" options={rankings} value={kind} onChange={setKind} />
    {novels.length ? <List>{novels.map((novel, index) => <NovelRow key={novel.id} rank={index + 1} novel={novel} title={novel.title} lines={[authorName(novel), figure(novel)]} onPress={() => router.push(`/novel/${novel.id}`)} />)}</List>
      : <Txt muted>Chưa có đủ dữ liệu để xếp hạng.</Txt>}
  </Section>;
}

function Discover({ feed }: { feed: HomeFeed }) {
  const router = useRouter();
  const [shelf, setShelf] = useState<typeof shelves[number][0]>('trending');
  const novels = pick(feed, feed.sections[shelf]).slice(0, 6);
  return <Section title="Khám phá" action={<TextButton title="Xem tất cả" label="Xem tất cả truyện" onPress={() => router.push('/explore')} />}>
    <Segmented label="Kệ truyện" options={shelves} value={shelf} onChange={setShelf} />
    {novels.length ? <NovelGrid novels={novels} /> : <Txt muted>Kệ này chưa có truyện.</Txt>}
  </Section>;
}

function Genres({ feed }: { feed: HomeFeed }) {
  const router = useRouter();
  const palette = usePalette();
  if (!feed.genres.length) return null;
  return <Section title="Thể loại"><View style={styles.genres}>{feed.genres.map(({ genre, count }) => <Pressable key={genre} accessibilityRole="link" accessibilityLabel={`${genre}, ${count} truyện`} onPress={() => router.push({ pathname: '/explore', params: { genre } })}
    style={({ pressed }) => [styles.genre, { borderColor: palette.border, backgroundColor: palette.card, opacity: pressed ? 0.7 : 1 }]}>
    <View style={[styles.genreSeal, { backgroundColor: genreStyle(genre).bg }]}><Txt style={styles.genreKanji}>{genreStyle(genre).kanji}</Txt></View><Txt>{genre}</Txt><Txt kind="small" muted>{count}</Txt>
  </Pressable>)}</View></Section>;
}

const styles = StyleSheet.create({
  header: { minHeight: 60, paddingLeft: 16, paddingRight: 6, flexDirection: 'row', alignItems: 'center' },
  logo: { fontFamily: fonts.kanji, fontSize: 20, lineHeight: 26, letterSpacing: 2 },
  name: { fontSize: 11, lineHeight: 14 },
  event: { padding: 12, borderRadius: 8 },
  genres: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  genre: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingLeft: 8, paddingRight: 14, borderWidth: 1, borderRadius: 8 },
  genreSeal: { width: 28, height: 28, borderRadius: 2, alignItems: 'center', justifyContent: 'center' },
  genreKanji: { color: '#f6f1e7', fontFamily: fonts.kanji, fontSize: 16, lineHeight: 24 },
});
