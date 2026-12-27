import { useLocalSearchParams, useRouter } from 'expo-router';
import { ProfileHead } from '@/components/account/ProfileHead';
import { ReaderLevel } from '@/components/account/ReaderLevel';
import { FriendActions } from '@/components/social/FriendActions';
import { NovelRow } from '@/components/novel/NovelRow';
import { Actions, Button, Empty, List, Notice, Screen, Section, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useResource } from '@/hooks/useResource';
import { useTask } from '@/hooks/useTask';
import api from '@/services/api/client';
import { listNovels } from '@/services/api/novelService';
import { getFriends, relationTo } from '@/services/api/social';
import type { User } from '@/types';
import { chapterCount, novelLength, readCount } from '@/utils/novel';

export default function UserScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const { busy, error, run } = useTask();
  const resource = useResource(async () => {
    const [profile, novels, follows, friends] = await Promise.all([
      api.get<{ user: User }>(`/auth/user/${encodeURIComponent(username)}`), listNovels({ author: username }),
      user ? api.get<string[]>(`/auth/follows/${user.id}`).then(response => response.data) : Promise.resolve<string[]>([]), user ? getFriends() : null,
    ]);
    return { profile: profile.data.user, novels: novels.filter(novel => chapterCount(novel) > 0), follows, friends };
  }, [username, user?.id]);
  const { data } = resource;
  if (!data) return <Screen title="" loading={resource.loading} error={resource.error} onRefresh={() => void resource.reload()} />;
  const { profile, novels } = data;
  const own = profile.id === user?.id, following = data.follows.includes(profile.username);
  const follow = () => run(async () => { await api.post('/auth/follow-author', { authorUsername: profile.username }); await resource.reload(); });
  return <Screen title={`@${profile.username}`} loading={resource.loading} error={resource.error} onRefresh={() => void resource.reload()}>
    <ProfileHead user={profile}><ReaderLevel xp={profile.xp} /></ProfileHead>
    <Notice message={error} />
    <Actions>
      {own ? <Button icon="settings" title="Sửa hồ sơ" onPress={() => router.push('/settings')} /> : <>
        {profile.roles.includes('author') && <Button icon="bell" title={following ? 'Đang theo dõi' : 'Theo dõi'} label={following ? 'Bỏ theo dõi' : 'Theo dõi tác giả'} disabled={busy} onPress={() => user ? void follow() : router.push('/login')} />}
        {data.friends && <FriendActions person={profile} relation={relationTo(data.friends, profile.id)} onChange={resource.reload} />}
      </>}
    </Actions>
    <Section title="Tác phẩm">{novels.length ? <List>{novels.map(novel => <NovelRow key={novel.id} novel={novel} title={novel.title} lines={[novelLength(novel), readCount(novel)]} onPress={() => router.push(`/novel/${novel.id}`)} />)}</List>
      : profile.roles.includes('author') ? <Txt muted>Chưa đăng truyện nào.</Txt> : <Empty title="Chưa có tác phẩm">Người này chưa đăng truyện nào.</Empty>}</Section>
  </Screen>;
}
