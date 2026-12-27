import { useRouter } from 'expo-router';
import { Button, Empty, Screen } from '@/components/ui';

export default function NotFoundScreen() {
  const router = useRouter();
  return <Screen title="Không tìm thấy trang">
    <Empty icon="search" title="Đường dẫn này không còn">Trang đã bị gỡ hoặc địa chỉ gõ sai.</Empty>
    <Button title="Về trang chủ" onPress={() => router.replace('/')} style={{ alignSelf: 'center' }} />
  </Screen>;
}
