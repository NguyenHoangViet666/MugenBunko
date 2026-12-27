import { useLocalSearchParams } from 'expo-router';
import { RichContent } from '@/components/content/RichContent';
import { Empty, Screen, Txt } from '@/components/ui';
import { useResource } from '@/hooks/useResource';
import api from '@/services/api/client';
import type { SystemEvent } from '@/types';

export default function EventScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { data, loading, error, reload } = useResource(async () => ({ event: (await api.get<SystemEvent[]>('/events')).data.find(event => event.id === id) }), [id]);
  return <Screen title="Sự kiện" loading={loading} error={error} onRefresh={() => void reload()}>
    {data?.event ? <><Txt kind="display">{data.event.title}</Txt><Txt kind="small" muted>{data.event.date}</Txt>{!!data.event.description && <Txt>{data.event.description}</Txt>}{!!data.event.content && <RichContent html={data.event.content} />}</>
      : data && <Empty icon="star" title="Sự kiện đã kết thúc hoặc bị gỡ" />}
  </Screen>;
}
