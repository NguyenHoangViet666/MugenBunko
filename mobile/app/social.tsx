import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SignInPrompt } from '@/components/account/AccountPage';
import { FriendActions } from '@/components/social/FriendActions';
import { Actions, Avatar, Button, Field, List, Notice, Screen, Section, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useResource } from '@/hooks/useResource';
import { useTask } from '@/hooks/useTask';
import api from '@/services/api/client';
import { getFriends, relationTo, type Friends } from '@/services/api/social';
import { getSocket } from '@/services/socket/socketClient';
import type { Person } from '@/types';

export default function SocialScreen() {
  const { user } = useAuth();
  if (!user) return <Screen title="Bạn bè"><SignInPrompt icon="users" title="Cần đăng nhập">Đăng nhập để kết bạn và nhắn tin với người đọc khác.</SignInPrompt></Screen>;
  return <FriendLists />;
}

function FriendLists() {
  const resource = useResource(getFriends);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<Person[] | null>(null);
  const online = useOnline(resource.data?.friends);
  const { busy, error, run } = useTask();
  const search = () => run(async () => setFound((await api.get<Person[]>('/social/users/search', { params: { q: query.trim() } })).data));
  const list = resource.data;
  const people = (items: Person[], lists: Friends) => <List>{items.map(person => <PersonRow key={person.id} person={person} online={online[person.id]}><FriendActions person={person} relation={relationTo(lists, person.id)} onChange={resource.reload} /></PersonRow>)}</List>;
  return <Screen title="Bạn bè" loading={resource.loading} error={resource.error} onRefresh={() => void resource.reload()}>
    <Notice message={error} />
    <Field label="Tìm người đọc" placeholder="Tên hoặc tên đăng nhập" value={query} onChangeText={value => { setQuery(value); if (!value) setFound(null); }} returnKeyType="search" autoCapitalize="none" autoCorrect={false} maxLength={50} onSubmitEditing={() => { if (query.trim()) void search(); }} />
    <Button icon="search" title="Tìm" busy={busy} disabled={!query.trim()} onPress={() => void search()} />
    {list && <>
      {found && <Section title="Kết quả">{found.length ? people(found, list) : <Txt muted>Không tìm thấy ai.</Txt>}</Section>}
      {list.received.length > 0 && <Section title={`Lời mời đang chờ (${list.received.length})`}>{people(list.received, list)}</Section>}
      <Section title={`Bạn bè (${list.friends.length})`}>{list.friends.length ? people(list.friends, list) : <Txt muted>Chưa có bạn nào. Tìm theo tên ở ô trên.</Txt>}</Section>
      {list.sent.length > 0 && <Section title={`Đã gửi lời mời (${list.sent.length})`}>{people(list.sent, list)}</Section>}
    </>}
  </Screen>;
}

function PersonRow({ person, online, children }: { person: Person; online?: boolean; children: React.ReactNode }) {
  const router = useRouter();
  return <View style={{ gap: 10 }}>
    <Pressable accessibilityRole="link" accessibilityLabel={`Hồ sơ ${person.displayname || person.username}`} onPress={() => router.push(`/user/${encodeURIComponent(person.username)}`)} style={styles.person}>
      <Avatar seed={person.avatarSeed || person.username} name={person.displayname} size={44} />
      <View style={{ flex: 1 }}><Txt kind="strong">{person.displayname || person.username}</Txt><Txt kind="small" muted>{`@${person.username}${online ? ', đang trực tuyến' : ''}`}</Txt></View>
    </Pressable>
    <Actions>{children}</Actions>
  </View>;
}

function useOnline(friends?: Person[]) {
  const [online, setOnline] = useState<Record<number, boolean>>({});
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !friends) return;
    const update = ({ userId, status }: { userId: number; status: string }) => setOnline(current => ({ ...current, [userId]: status === 'online' }));
    socket.emit('check_online_status', friends.map(friend => friend.id), setOnline);
    socket.on('friend_status_change', update);
    return () => { socket.off('friend_status_change', update); };
  }, [friends]);
  return online;
}

const styles = StyleSheet.create({ person: { flexDirection: 'row', alignItems: 'center', gap: 12 } });
