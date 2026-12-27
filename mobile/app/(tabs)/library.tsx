import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { timeAgo } from '../../../shared/timeAgo';
import { NovelRow } from '@/components/novel/NovelRow';
import { Button, Empty, IconButton, List, MenuRow, Notice, Screen, Segmented, TextButton, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useResource } from '@/hooks/useResource';
import { errorMessage } from '@/services/api/client';
import { listNovels } from '@/services/api/novelService';
import { forgetProgress, getReadingList, isFinished, readingRatio, syncReadingProgress } from '@/services/storage/readingProgress';
import type { Novel, ReadingProgress } from '@/types';
import { authorName, novelLength } from '@/utils/novel';
import { confirmAction } from '@/utils/confirm';

type Shelf = 'reading' | 'finished' | 'saved';

export default function LibraryScreen() {
  const { user, toggleBookmark } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const reader = user?.id ?? null;
  const [shelf, setShelf] = useState<Shelf>('reading');
  const library = useResource(async () => {
    let novels: Novel[] = [], offline = '';
    if (reader !== null) {
      try { novels = await listNovels({ scope: 'library' }); await syncReadingProgress(reader, novels); }
      catch (error) { offline = errorMessage(error); }
    }
    return { novels, offline, progress: await getReadingList(reader) };
  }, [reader]);
  const progress = library.data?.progress || [];
  const reading = progress.filter(item => !isFinished(item));
  const finished = progress.filter(isFinished);
  const saved = (library.data?.novels || []).filter(novel => user?.bookmarks.includes(novel.id));
  const options = [['reading', `Đang đọc (${reading.length})`], ['finished', `Đã xong (${finished.length})`], ['saved', `Đã lưu (${saved.length})`]] as const;
  const forget = (item: ReadingProgress) => confirmAction(`Bỏ “${item.novelTitle}” khỏi máy này?`, 'Bỏ', () => void forgetProgress(reader, item.novelId).then(library.reload),
    reader === null ? 'Chỗ đọc dở của truyện này sẽ mất.' : 'Chỗ đọc dở đã lưu trong tài khoản vẫn còn và hiện lại khi đồng bộ.');

  const open = (item: ReadingProgress) => router.push(`/reader/${item.novelId}/${item.lastChapterIndex}`);
  const row = (item: ReadingProgress) => <NovelRow key={item.novelId} novel={{ id: item.novelId, title: item.novelTitle, cover: item.novelCover, genre: item.novelGenre }} title={item.novelTitle}
    lines={[item.lastChapterTitle, isFinished(item) ? `Đọc xong ${item.totalChapters} chương` : `Đọc ${timeAgo(item.updatedAt)}`]} progress={isFinished(item) ? undefined : readingRatio(item)} onPress={() => open(item)}>
    {reader === null && <IconButton icon="close" label={`Bỏ ${item.novelTitle}`} onPress={() => forget(item)} />}
  </NovelRow>;
  return <Screen tab title="Tủ sách" loading={library.loading} error={library.error} onRefresh={() => void library.reload()}>
    {library.data?.offline ? <Notice message={`${library.data.offline} Đang hiện phần đã lưu trên máy.`} tone="info" /> : null}
    <Segmented label="Kệ" options={options} value={shelf} onChange={setShelf} />
    {library.data && shelf === 'reading' && (reading.length ? <List>{reading.map(row)}</List> : <Nothing title="Chưa đọc dở truyện nào">Mở một chương, chỗ bạn dừng lại sẽ nằm ở đây.</Nothing>)}
    {library.data && shelf === 'finished' && (finished.length ? <List>{finished.map(row)}</List> : <Nothing title="Chưa đọc xong truyện nào">Đọc hết các chương đã đăng của một truyện thì truyện đó chuyển sang kệ này.</Nothing>)}
    {library.data && shelf === 'saved' && (saved.length ? <List>{saved.map(novel => <NovelRow key={novel.id} novel={novel} title={novel.title} lines={[authorName(novel), novelLength(novel)]} onPress={() => router.push(`/novel/${novel.id}`)}>
      <IconButton icon="bookmark" filled active label={`Bỏ lưu ${novel.title}`} onPress={() => void toggleBookmark(novel.id).catch(error => showToast(errorMessage(error)))} /></NovelRow>)}</List>
      : <Nothing title="Chưa lưu truyện nào">Bấm dấu trang trên bìa truyện để cất vào đây.</Nothing>)}
    {user ? <MenuRow icon="shelf" title="Kệ sách riêng" detail="Gom truyện theo ý bạn và chia sẻ cho bạn bè" onPress={() => router.push('/collections')} />
      : <View><Txt muted>Tủ sách này chỉ nằm trên máy. Đăng nhập để lưu truyện và đọc tiếp trên máy khác.</Txt><TextButton title="Đăng nhập" onPress={() => router.push('/login')} /></View>}
  </Screen>;
}

function Nothing({ title, children }: { title: string; children: string }) {
  const router = useRouter();
  return <Empty icon="book" title={title}><Txt muted style={{ textAlign: 'center' }}>{children}</Txt><Button title="Tìm truyện để đọc" onPress={() => router.push('/explore')} /></Empty>;
}
