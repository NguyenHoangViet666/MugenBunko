import { Platform, Share } from 'react-native';
import { SERVER_HOST } from '@/services/api/client';

/** Địa chỉ trang web tương ứng, để người nhận mở được dù chưa cài app. */
export const webLink = (path: string) => (process.env.EXPO_PUBLIC_WEB_URL || SERVER_HOST).replace(/\/$/, '') + path;

/** Mở khung chia sẻ của máy; trình duyệt không có thì chép liên kết. Trả về câu báo nếu cần hiện. */
export async function shareLink(title: string, path: string): Promise<string | null> {
  const url = webLink(path);
  if (Platform.OS === 'web' && !navigator.share) { await navigator.clipboard.writeText(url); return 'Đã sao chép liên kết.'; }
  // iOS nhận riêng url, Android chỉ nhận chữ.
  await Share.share(Platform.OS === 'ios' ? { message: title, url } : { title, message: `${title}\n${url}` });
  return null;
}
