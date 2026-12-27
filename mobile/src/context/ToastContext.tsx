import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Txt } from '@/components/ui/Txt';
import { usePalette } from '@/theme';

const ToastContext = createContext({ showToast: (_message: string) => {} });
export const useToast = () => useContext(ToastContext);

/** Lời nhắn ngắn hiện ở chân màn hình, tự tắt. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState({ id: 0, message: '' });
  const showToast = useCallback((message: string) => setToast(previous => ({ id: previous.id + 1, message })), []);
  useEffect(() => {
    if (!toast.message) return;
    const timer = setTimeout(() => setToast(previous => ({ ...previous, message: '' })), 3500);
    return () => clearTimeout(timer);
  }, [toast.id]);
  const value = useMemo(() => ({ showToast }), [showToast]);
  return <ToastContext.Provider value={value}>
    {children}
    {!!toast.message && <View pointerEvents="none" style={[styles.place, { bottom: insets.bottom + 72 }]}>
      <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.toast, { backgroundColor: palette.text }]}><Txt style={{ color: palette.card }}>{toast.message}</Txt></View>
    </View>}
  </ToastContext.Provider>;
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, maxWidth: 480 },
});
