import { useLocalSearchParams, useRouter } from 'expo-router';
import { NovelRow } from '@/components/novel/NovelRow';
import { List, Screen, Txt } from '@/components/ui';
import { useResource } from '@/hooks/useResource';
import api from '@/services/api/client';
import type { Novel } from '@/types';
import { authorName } from '@/utils/novel';

interface PublicCollection { name: string; description: string; ownerName: string; novels: Novel[] }

export default function PublicCollectionScreen() {
  const { shareId } = useLocalSearchParams<{ shareId: string }>();
  const router = useRouter();
  const { data, loading, error, reload } = useResource(async () => (await api.get<PublicCollection>(`/library/public/${encodeURIComponent(shareId)}`)).data, [shareId]);
  return <Screen title={data?.name || 'Kệ sách'} loading={loading} error={error} onRefresh={() => void reload()}>
    {data && <><Txt muted>{`Kệ của ${data.ownerName}, ${data.novels.length} truyện`}</Txt>{!!data.description && <Txt>{data.description}</Txt>}
      <List>{data.novels.map(novel => <NovelRow key={novel.id} novel={novel} title={novel.title} lines={[authorName(novel), novel.genre]} onPress={() => router.push(`/novel/${novel.id}`)} />)}</List></>}
  </Screen>;
}
