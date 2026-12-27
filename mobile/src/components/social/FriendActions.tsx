import { useRouter } from 'expo-router';
import { Button } from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { useTask } from '@/hooks/useTask';
import api, { errorMessage } from '@/services/api/client';
import type { Relation } from '@/services/api/social';
import { confirmAction } from '@/utils/confirm';

interface FriendActionsProps { person: { id: number; username: string; displayname: string }; relation: Relation; onChange: () => Promise<unknown> }

/** Nút kết bạn, nhận lời, nhắn tin tùy theo quan hệ hiện tại với một người. */
export function FriendActions({ person, relation, onChange }: FriendActionsProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { busy, run } = useTask();
  const send = (command: 'request' | 'accept' | 'decline', done: string) => void run(async () => {
    try { await api.post(`/social/friends/${command}`, { friendId: person.id }); showToast(done); }
    catch (error) { showToast(errorMessage(error)); return; }
    await onChange();
  });
  const label = (verb: string) => `${verb} ${person.displayname || person.username}`;
  if (relation === 'friends') return <>
    <Button icon="forum" title="Nhắn tin" label={label('Nhắn tin cho')} onPress={() => router.push({ pathname: '/chat/[id]', params: { id: person.id, name: person.displayname } })} />
    <Button title="Hủy kết bạn" label={label('Hủy kết bạn với')} disabled={busy} onPress={() => confirmAction(`${label('Hủy kết bạn với')}?`, 'Hủy kết bạn', () => send('decline', 'Đã hủy kết bạn.'))} />
  </>;
  if (relation === 'received') return <><Button title="Nhận lời kết bạn" label={label('Nhận lời kết bạn của')} disabled={busy} onPress={() => send('accept', 'Hai bạn đã là bạn bè.')} /><Button title="Từ chối" label={label('Từ chối')} disabled={busy} onPress={() => send('decline', 'Đã từ chối lời mời.')} /></>;
  if (relation === 'sent') return <Button title="Thu lại lời mời" label={label('Thu lại lời mời gửi')} disabled={busy} onPress={() => send('decline', 'Đã thu lại lời mời.')} />;
  return <Button icon="users" title="Kết bạn" label={label('Kết bạn với')} disabled={busy} onPress={() => send('request', 'Đã gửi lời mời kết bạn.')} />;
}
