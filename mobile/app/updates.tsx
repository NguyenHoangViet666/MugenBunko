import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { timeAgo } from '../../shared/timeAgo';
import { SignInPrompt } from '@/components/account/AccountPage';
import { Empty, List, Notice, Screen, Segmented, TextButton, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useResource } from '@/hooks/useResource';
import { useTask } from '@/hooks/useTask';
import api from '@/services/api/client';
import type { Announcement, SystemEvent } from '@/types';

const tabs = [['mine', 'Của tôi'], ['authors', 'Tin tác giả'], ['events', 'Sự kiện']] as const;

export default function UpdatesScreen() {
  const { user, refreshUser } = useAuth();
  const router = useRouter();
  const { busy, error, run } = useTask();
  const [tab, setTab] = useState<typeof tabs[number][0]>('mine');
  const resource = useResource(async () => {
    const [events, announcements] = await Promise.all([api.get<SystemEvent[]>('/events'), api.get<Announcement[]>('/announcements'), user && refreshUser()]);
    return { events: events.data.filter(event => event.status !== 'draft'), announcements: announcements.data };
  }, [user?.id]);
  const notifications = user?.notifications || [];
  const readAll = () => run(async () => { await api.post('/auth/notifications/read-all', {}); await refreshUser(); });
  return <Screen title="Thông báo" loading={resource.loading} error={resource.error} onRefresh={() => void resource.reload()}>
    <Segmented label="Loại thông báo" options={tabs} value={tab} onChange={setTab} />
    <Notice message={error} />
    {tab === 'mine' && (!user ? <SignInPrompt icon="bell" title="Cần đăng nhập">Đăng nhập để nhận tin khi truyện đã lưu có chương mới.</SignInPrompt> : <>
      {notifications.some(item => !item.read) && <TextButton title="Đánh dấu tất cả đã đọc" disabled={busy} onPress={() => void readAll()} />}
      {notifications.length ? <List>{notifications.map(item => <View key={item.id}><Txt kind={item.read ? 'body' : 'strong'} muted={!!item.read}>{item.text}</Txt><Txt kind="small" muted>{item.read ? item.date : `${item.date}, chưa đọc`}</Txt></View>)}</List>
        : <Empty icon="bell" title="Chưa có thông báo">Chương mới, lời mời kết bạn và trả lời của bạn sẽ hiện ở đây.</Empty>}
    </>)}
    {tab === 'authors' && resource.data && (resource.data.announcements.length ? <List>{resource.data.announcements.map(item => <Pressable key={item.id} accessibilityRole="link" onPress={() => router.push(`/novel/${item.novel_id}`)}>
      <Txt kind="strong">{item.novelTitle}</Txt><Txt>{item.text}</Txt><Txt kind="small" muted>{timeAgo(item.created_at)}</Txt></Pressable>)}</List> : <Empty icon="pen" title="Chưa có tin nào">Tác giả nhắn gì cho độc giả sẽ hiện ở đây.</Empty>)}
    {tab === 'events' && resource.data && (resource.data.events.length ? <List>{resource.data.events.map(event => <Pressable key={event.id} accessibilityRole="link" onPress={() => router.push(`/event/${event.id}`)}>
      <Txt kind="strong">{event.title}</Txt>{!!event.description && <Txt lines={2}>{event.description}</Txt>}<Txt kind="small" muted>{event.date}</Txt></Pressable>)}</List> : <Empty icon="star" title="Chưa có sự kiện">Sự kiện của thư viện sẽ hiện ở đây.</Empty>)}
  </Screen>;
}
