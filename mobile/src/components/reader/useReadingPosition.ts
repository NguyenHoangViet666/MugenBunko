import { useCallback, useEffect, useRef } from 'react';
import { AppState, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView } from 'react-native';
import { saveReadingProgress, type ReaderId } from '@/services/storage/readingProgress';
import type { ReadingProgress } from '@/types';

const SAVE_EVERY = 2000;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

/**
 * Đưa trang về đúng đoạn đang đọc dở và ghi lại vị trí khi cuộn.
 * Vị trí tính theo đoạn văn nên đổi cỡ chữ hay sang máy khác vẫn về đúng chỗ.
 */
export function useReadingPosition(reader: ReaderId, initial: ReadingProgress) {
  const scroll = useRef<ScrollView>(null);
  const progress = useRef(initial);
  const blocks = useRef<Array<{ y: number; height: number } | undefined>>([]);
  const bodyTop = useRef(0);
  const viewport = useRef(0);
  const restored = useRef(false);
  const lastSaved = useRef(0);
  const waiting = useRef<ReturnType<typeof setTimeout> | null>(null);

  const save = useCallback(() => {
    if (waiting.current) clearTimeout(waiting.current);
    waiting.current = null;
    lastSaved.current = Date.now();
    void saveReadingProgress(reader, { ...progress.current, updatedAt: new Date().toISOString() }).catch(() => {});
  }, [reader]);
  const restore = () => {
    const { paragraphIndex, paragraphOffset } = progress.current;
    const block = blocks.current[paragraphIndex];
    if (restored.current || !block) return;
    restored.current = true;
    if (paragraphIndex || paragraphOffset) scroll.current?.scrollTo({ y: Math.max(0, bodyTop.current + block.y + block.height * paragraphOffset), animated: false });
  };

  // Mở chương là đã tính đang đọc; rời trang hoặc ẩn app thì ghi lần cuối.
  useEffect(() => {
    save();
    const subscription = AppState.addEventListener('change', save);
    return () => { save(); subscription.remove(); };
  }, [save]);

  return {
    ratio: () => progress.current.scrollRatio,
    onBodyLayout: (event: LayoutChangeEvent) => { bodyTop.current = event.nativeEvent.layout.y; restore(); },
    onBlockLayout: (index: number, y: number, height: number) => { blocks.current[index] = { y, height }; restore(); },
    scrollProps: {
      ref: scroll,
      scrollEventThrottle: 250,
      onLayout: (event: LayoutChangeEvent) => { viewport.current = event.nativeEvent.layout.height; },
      // Chương ngắn vừa một màn hình thì không cuộn được: coi như đã xem hết.
      onContentSizeChange: (_width: number, height: number) => { if (height <= viewport.current + 24) progress.current.scrollRatio = 1; },
      onScroll: ({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }: NativeSyntheticEvent<NativeScrollEvent>) => {
        if (!restored.current) return;
        const position = Math.max(0, contentOffset.y - bodyTop.current);
        const index = blocks.current.findIndex(block => block && block.y + block.height > position);
        const block = blocks.current[index];
        progress.current = { ...progress.current, scrollRatio: clamp(contentOffset.y / Math.max(1, contentSize.height - layoutMeasurement.height)),
          ...(block ? { paragraphIndex: index, paragraphOffset: clamp((position - block.y) / Math.max(1, block.height)) } : {}) };
        // Lần cuộn cuối luôn được ghi, dù nó rơi vào giữa hai lần ghi.
        waiting.current ??= setTimeout(save, Math.max(0, lastSaved.current + SAVE_EVERY - Date.now()));
      },
      onScrollEndDrag: save,
      onMomentumScrollEnd: save,
    },
  };
}
