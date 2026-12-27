import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { TextButton, Txt, usePalette } from '@/components/ui';

/** Lời mời đăng nhập gọn trong một dòng, đặt ngay chỗ cần tài khoản. */
export function Invitation({ action }: { action: string }) {
  const palette = usePalette();
  const router = useRouter();
  return <View style={[styles.box, { backgroundColor: palette.groove }]}><TextButton title="Đăng nhập" onPress={() => router.push('/login')} /><Txt>{`để ${action}.`}</Txt></View>;
}

const styles = StyleSheet.create({ box: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 } });
