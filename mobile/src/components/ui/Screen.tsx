import type { ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { usePalette } from '@/theme';
import { IconButton } from './Button';
import { Notice } from './Feedback';
import { Txt } from './Txt';

const behavior = Platform.OS === 'ios' ? 'padding' : 'height';

/** Khung chung: nền, vùng an toàn và chỗ cho bàn phím. */
export function Frame({ children, edges = ['top', 'bottom'] }: { children: ReactNode; edges?: Edge[] }) {
  const palette = usePalette();
  return <SafeAreaView edges={edges} style={[styles.fill, { backgroundColor: palette.background }]}><KeyboardAvoidingView style={styles.fill} behavior={behavior}>{children}</KeyboardAvoidingView></SafeAreaView>;
}

export function TopBar({ title, right, onBack }: { title: string; right?: ReactNode; onBack?: () => void }) {
  const router = useRouter();
  return <View style={styles.bar}>
    <IconButton icon="back" label="Quay lại" onPress={onBack || (() => router.canGoBack() ? router.back() : router.replace('/'))} />
    <Txt kind="heading" lines={1} style={styles.fill}>{title}</Txt>{right}
  </View>;
}

interface ScrollProps { children?: ReactNode; loading?: boolean; refreshing?: boolean; error?: string; onRefresh?: () => void }

/** Phần cuộn của một trang, kèm kéo xuống để tải lại và chỗ báo lỗi. */
export function ScrollPage({ children, loading, refreshing = loading, error, onRefresh }: ScrollProps) {
  const palette = usePalette();
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}
    refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={palette.muted} /> : undefined}>
    <Notice message={error} onRetry={onRefresh} />
    {loading && !error && <ActivityIndicator color={palette.muted} accessibilityLabel="Đang tải" />}
    {children}
  </ScrollView>;
}

interface PageProps extends ScrollProps { title: string; right?: ReactNode; tab?: boolean }

/** Một trang cuộn. `tab` là trang gốc của thanh dưới: tiêu đề lớn, không có nút quay lại. */
export function Screen({ title, children, loading, error, onRefresh, right, tab }: PageProps) {
  return <Frame edges={tab ? ['top'] : undefined}>
    {tab ? <View style={styles.tabBar}><Txt kind="title" style={styles.fill}>{title}</Txt>{right}</View> : <TopBar title={title} right={right} />}
    <ScrollPage loading={loading} error={error} onRefresh={onRefresh}>{children}</ScrollPage>
  </Frame>;
}

/** Cửa sổ phủ toàn màn hình cho biểu mẫu và nội dung xem trước. */
export function Sheet({ title, visible, onClose, children }: { title: string; visible: boolean; onClose: () => void; children?: ReactNode }) {
  return <Modal visible={visible} animationType="slide" onRequestClose={onClose}><Frame>
    <View style={styles.bar}><Txt kind="heading" lines={2} style={[styles.fill, styles.sheetTitle]}>{title}</Txt><IconButton icon="close" label="Đóng" onPress={onClose} /></View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>{children}</ScrollView>
  </Frame></Modal>;
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return <View style={styles.section}><View style={styles.heading}><Txt kind="heading" style={styles.fill}>{title}</Txt>{action}</View>{children}</View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { minHeight: 52, paddingHorizontal: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
  sheetTitle: { paddingLeft: 10 },
  tabBar: { minHeight: 60, paddingLeft: 16, paddingRight: 6, flexDirection: 'row', alignItems: 'center' },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 16 },
  section: { gap: 12, paddingTop: 12 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
