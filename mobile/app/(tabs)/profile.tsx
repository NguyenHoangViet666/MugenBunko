import { useState } from 'react';
import { useRouter } from 'expo-router';
import { SignInPrompt } from '@/components/account/AccountPage';
import { ProfileHead } from '@/components/account/ProfileHead';
import { ReaderLevel } from '@/components/account/ReaderLevel';
import { List, MenuRow, Notice, Screen } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useResource } from '@/hooks/useResource';
import { useTask } from '@/hooks/useTask';
import api from '@/services/api/client';

export default function ProfileScreen() {
  const { user, hasRole, refreshUser, logout } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const [messages, setMessages] = useState(0);
  const { error, run } = useTask();
  const profile = useResource(async () => {
    if (!user?.id) return;
    const [, unread] = await Promise.all([refreshUser(), api.get<{ unreadCount: number }>('/social/messages/unread-count').catch(() => null)]);
    setMessages(Number(unread?.data.unreadCount) || 0);
  }, [user?.id]);
  const unread = user?.notifications?.filter(item => !item.read).length || 0;
  return <Screen tab title="Cá nhân" error={profile.error} onRefresh={user ? () => void profile.reload() : undefined}>
    {user ? <ProfileHead user={user}><ReaderLevel xp={user.xp} /></ProfileHead>
      : <SignInPrompt icon="user" title="Bạn đang đọc với tư cách khách">Đăng nhập để giữ tủ sách trên mọi máy, bình luận và theo dõi tác giả.</SignInPrompt>}
    <Notice message={error} />
    <List>
      {user && <MenuRow icon="bell" title="Thông báo" badge={unread} onPress={() => router.push('/updates')} />}
      {user && <MenuRow icon="users" title="Bạn bè và tin nhắn" badge={messages} onPress={() => router.push('/social')} />}
      {user && <MenuRow icon="shelf" title="Kệ sách riêng" onPress={() => router.push('/collections')} />}
      {user && <MenuRow icon="pen" title="Studio tác giả" detail={hasRole('author') ? undefined : 'Đăng ký để bắt đầu viết'} onPress={() => router.push('/studio')} />}
      {hasRole('admin', 'moderator') && <MenuRow icon="shield" title={hasRole('admin') ? 'Quản trị' : 'Kiểm duyệt'} onPress={() => router.push('/moderation')} />}
      <MenuRow icon="vote" title="Bầu kiểm duyệt viên" onPress={() => router.push('/elections')} />
      <MenuRow icon="rules" title="Quy định cộng đồng" onPress={() => router.push('/rules')} />
      <MenuRow icon="settings" title="Cài đặt" detail={user ? 'Hồ sơ, mật khẩu, giao diện' : 'Giao diện sáng, tối'} onPress={() => router.push('/settings')} />
      {user && <MenuRow icon="exit" danger title="Đăng xuất" onPress={() => void run(async () => { await logout(); showToast('Đã đăng xuất.'); })} />}
    </List>
  </Screen>;
}
