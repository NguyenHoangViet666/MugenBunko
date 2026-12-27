import { useState } from 'react';
import { useRouter } from 'expo-router';
import { NovelRow } from '@/components/novel/NovelRow';
import { AuthorGate } from '@/components/studio/AuthorGate';
import { NovelForm } from '@/components/studio/NovelForm';
import { Button, Empty, List, Screen } from '@/components/ui';
import { useResource } from '@/hooks/useResource';
import { listNovels } from '@/services/api/novelService';
import { novelStatus, readCount } from '@/utils/novel';

export default function StudioScreen() {
  return <AuthorGate><MyNovels /></AuthorGate>;
}

function MyNovels() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const { data, loading, error, reload } = useResource(() => listNovels({ scope: 'mine' }));
  return <Screen title="Studio tác giả" loading={loading} error={error} onRefresh={() => void reload()}>
    <Button kind="primary" icon="plus" title="Truyện mới" onPress={() => setCreating(true)} style={{ alignSelf: 'flex-start' }} />
    {data?.length === 0 && <Empty icon="pen" title="Chưa có truyện nào">Tạo truyện rồi viết chương đầu tiên.</Empty>}
    {!!data?.length && <List>{data.map(novel => {
      const chapters = novel.chapters || [], waiting = chapters.filter(chapter => chapter.status === 'pending').length;
      return <NovelRow key={novel.id} novel={novel} title={novel.title} lines={[`${novelStatus(novel)}, ${novel.chapters_count ?? chapters.length} chương`, waiting > 0 && `${waiting} chương chờ duyệt`, readCount(novel)]} onPress={() => router.push(`/studio/${novel.id}`)} />;
    })}</List>}
    <NovelForm visible={creating} onClose={() => setCreating(false)} onSaved={id => { setCreating(false); router.push(`/studio/${id}`); }} />
  </Screen>;
}
