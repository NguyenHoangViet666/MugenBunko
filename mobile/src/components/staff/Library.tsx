import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { NovelRow } from '@/components/novel/NovelRow';
import { Actions, Button, Field, List, Loading, Notice, Sheet, TextButton, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useResource } from '@/hooks/useResource';
import api from '@/services/api/client';
import { listNovels, publishedChapters } from '@/services/api/novelService';
import type { Novel } from '@/types';
import { confirmAction } from '@/utils/confirm';
import { authorName, novelLength } from '@/utils/novel';
import { useStaffAction } from './useStaffAction';

const PAGE = 30;

/** Mọi truyện trong thư viện: ẩn chương đã đăng, và với quản trị viên thì khóa cả truyện. */
export function Library() {
  const router = useRouter();
  const { hasRole } = useAuth();
  const { data, loading, error, reload } = useResource(() => listNovels());
  const staff = useStaffAction(reload);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [opened, setOpened] = useState<number | null>(null);
  const term = query.trim().toLocaleLowerCase('vi');
  const found = (data || []).filter(novel => `${novel.title} ${authorName(novel)}`.toLocaleLowerCase('vi').includes(term));
  const novel = data?.find(item => item.id === opened);
  const lock = (item: Novel) => {
    const locking = item.status !== 'suspended';
    confirmAction(`${locking ? 'Khóa' : 'Mở lại'} “${item.title}”?`, locking ? 'Khóa' : 'Mở lại', () => void staff.act(() => api.post(`/admin/novels/${item.id}/status`, { status: locking ? 'suspended' : 'active' }), locking ? 'Đã khóa truyện.' : 'Đã mở lại truyện.'), locking ? 'Truyện biến mất khỏi thư viện cho tới khi được mở lại.' : undefined);
  };
  if (!data) return error ? <Notice message={error} onRetry={() => void reload()} /> : <Loading />;
  return <>
    <Field label="Tìm truyện" placeholder="Tên truyện hoặc tác giả" value={query} onChangeText={value => { setQuery(value); setLimit(PAGE); }} />
    <Notice message={error || staff.error} />
    <Txt kind="small" muted>{loading ? 'Đang tải lại' : `${found.length} truyện`}</Txt>
    <List>{found.slice(0, limit).map(item => <View key={item.id} style={{ gap: 10 }}>
      <NovelRow novel={item} title={item.title} lines={[authorName(item), novelLength(item)]} onPress={() => router.push(`/novel/${item.id}`)} />
      <Actions>
        <Button title="Ẩn chương" label={`Ẩn chương của ${item.title}`} disabled={!publishedChapters(item).length} onPress={() => setOpened(item.id)} />
        {hasRole('admin') && <><Button title="Mở studio" label={`Mở studio của ${item.title}`} onPress={() => router.push(`/studio/${item.id}`)} />
          <Button kind="danger" title={item.status === 'suspended' ? 'Mở lại' : 'Khóa'} label={`${item.status === 'suspended' ? 'Mở lại' : 'Khóa'} ${item.title}`} disabled={staff.busy} onPress={() => lock(item)} /></>}
      </Actions>
    </View>)}</List>
    {found.length > limit && <Button title="Xem thêm" onPress={() => setLimit(value => value + PAGE)} />}
    <Sheet title={novel?.title || ''} visible={!!novel} onClose={() => setOpened(null)}>{novel && <>
      <Txt muted>Chương bị ẩn trở về bản nháp để tác giả sửa, không bị xóa.</Txt>
      <Notice message={staff.error} />
      <List>{publishedChapters(novel).map(chapter => <View key={chapter.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><Txt>{chapter.title}</Txt></View>
        <TextButton danger title="Ẩn" label={`Ẩn ${chapter.title}`} disabled={staff.busy} onPress={() => confirmAction(`Ẩn “${chapter.title}”?`, 'Ẩn chương', () => void staff.act(() => api.post(`/mod/chapters/${chapter.id}/action`, { action: 'reject' }), 'Đã ẩn chương.'))} /></View>)}</List>
    </>}</Sheet>
  </>;
}
