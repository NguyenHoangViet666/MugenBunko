import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api/client';
import { markChapterCompleted } from '@/services/storage/readingProgress';
import type { Chapter } from '@/types';

/** Ghi nhận đọc xong: máy chủ đòi một phiên đọc ít nhất 15 giây và cuộn tới cuối chương. Khách thì chỉ cộng lượt đọc. */
export function useCompletion(chapter: Chapter, ratio: () => number): boolean {
  const { user, refreshUser } = useAuth();
  const reader = user?.id;
  const [completed, setCompleted] = useState(false);
  useEffect(() => { void api.post(`/novels/${chapter.novel_id}/read-increment`, {}).catch(() => {}); }, [chapter.id]);
  useEffect(() => {
    if (!reader || chapter.status !== 'published') return;
    let disposed = false, busy = false, done = false, session = '', seconds = 0, retryAt = 0;
    const tick = async () => {
      if (disposed || busy || done || AppState.currentState !== 'active') return;
      seconds++;
      if (Date.now() < retryAt) return;
      busy = true;
      try {
        if (!session) session = (await api.post<{ sessionId: string }>('/reader/sessions', { chapterId: chapter.id })).data.sessionId;
        if (!disposed && seconds >= 15 && ratio() >= 0.9) {
          await api.post('/reader/complete', { chapterId: chapter.id, sessionId: session, scrollRatio: ratio() });
          done = true;
          await markChapterCompleted(reader, chapter.novel_id, chapter.id);
          if (!disposed) setCompleted(true);
          void refreshUser().catch(() => {});
        }
      } catch (error) {
        if ((error as { response?: { status?: number } }).response?.status === 409) session = '';
        retryAt = Date.now() + 15000;
      } finally { busy = false; }
    };
    const timer = setInterval(() => void tick(), 1000);
    return () => { disposed = true; clearInterval(timer); };
  }, [chapter.id, reader]);
  return completed;
}
