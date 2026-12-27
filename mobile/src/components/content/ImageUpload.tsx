import { Image, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Actions, Button, Notice } from '@/components/ui';
import { useTask } from '@/hooks/useTask';
import api, { assetUrl, InputError, SERVER_HOST } from '@/services/api/client';

const MAX_BASE64 = 6.6 * 1024 * 1024; // Khoảng 5 MB ảnh.

/** Chọn ảnh trong máy, thu nhỏ rồi tải lên. `value` để trống thì không hiện ảnh xem trước. */
export function ImageUpload({ value, onChange, label = 'Chọn ảnh từ máy' }: { value?: string; onChange: (url: string) => void; label?: string }) {
  const { busy, error, run } = useTask();
  const choose = () => run(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const context = ImageManipulator.manipulate(asset.uri);
    if (asset.width > 1600) context.resize({ width: 1600 });
    const image = await (await context.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
    if (!image.base64 || image.base64.length > MAX_BASE64) throw new InputError('Ảnh quá lớn. Hãy chọn ảnh nhỏ hơn 5 MB.');
    const { data } = await api.post<{ url: string }>('/upload', { image: `data:image/jpeg;base64,${image.base64}`, type: 'mobile' }, { timeout: 30000 });
    // Máy chủ chạy ở máy cá nhân có thể trả về localhost; điện thoại phải dùng địa chỉ đã cấu hình.
    const url = new URL(data.url, SERVER_HOST);
    onChange(['localhost', '127.0.0.1'].includes(url.hostname) ? `${SERVER_HOST}${url.pathname}` : url.href);
  });
  return <View style={{ gap: 8 }}>
    {!!value && <Image accessibilityLabel="Ảnh đã chọn" source={{ uri: assetUrl(value) }} resizeMode="contain" style={{ width: '100%', height: 200 }} />}
    <Notice message={error} />
    <Actions><Button icon="image" title={busy ? 'Đang tải ảnh' : label} busy={busy} onPress={() => void choose()} />{!!value && <Button title="Bỏ ảnh" disabled={busy} onPress={() => onChange('')} />}</Actions>
  </View>;
}
