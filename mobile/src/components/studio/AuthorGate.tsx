import type { ReactNode } from 'react';
import { SignInPrompt } from '@/components/account/AccountPage';
import { Button, Empty, Notice, Screen, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useTask } from '@/hooks/useTask';
import api from '@/services/api/client';

/** Chỉ tác giả và quản trị viên vào được studio; người khác thấy lời mời đăng ký. */
export function AuthorGate({ children }: { children: ReactNode }) {
  const { user, hasRole, refreshUser } = useAuth();
  const { busy, error, run } = useTask();
  if (hasRole('author', 'admin')) return children;
  if (!user) return <Screen title="Studio tác giả"><SignInPrompt icon="pen" title="Viết truyện của bạn">Đăng nhập để đăng ký làm tác giả.</SignInPrompt></Screen>;
  const pending = user.author_request === 'pending';
  return <Screen title="Studio tác giả" onRefresh={() => void refreshUser()}>
    <Empty icon="pen" title={pending ? 'Yêu cầu đang chờ duyệt' : 'Viết truyện của bạn'}>{pending ? 'Quản trị viên sẽ xem yêu cầu. Khi được duyệt, bạn nhận thông báo và mở được studio.' : 'Tác giả đăng truyện dài kỳ, hẹn giờ ra chương và nhắn tin cho độc giả. Chương mới được duyệt trước khi đăng.'}</Empty>
    {user.author_request === 'rejected' && <Txt>Yêu cầu trước của bạn chưa được duyệt. Bạn có thể gửi lại.</Txt>}
    <Notice message={error} />
    {!pending && <Button kind="primary" title="Đăng ký làm tác giả" busy={busy} onPress={() => void run(async () => { await api.post('/auth/request-author-role', {}); await refreshUser(); })} />}
  </Screen>;
}
