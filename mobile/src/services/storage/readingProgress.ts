import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '@/services/api/client';
import type { Novel, ReadingProgress } from '@/types';
import { authorName, chapterCount } from '@/utils/novel';

// Tiến độ đọc nằm trên máy trước, máy chủ sau. Khách có kệ riêng; đăng nhập thì kệ đó nhập vào tài khoản.
export type ReaderId = number | null;
type Remote = Pick<ReadingProgress, 'novelId' | 'scrollRatio' | 'paragraphIndex' | 'paragraphOffset' | 'completedChapterIds'> & { chapterId: number; chapterIndex: number; updatedAt: number };

const key = (reader: ReaderId) => `mugen_progress_${reader ?? 'guest'}`;
async function read(reader: ReaderId): Promise<ReadingProgress[]> {
  try { const list = JSON.parse(await AsyncStorage.getItem(key(reader)) || '[]'); return Array.isArray(list) ? list : []; } catch { return []; }
}

let queue: Promise<unknown> = Promise.resolve();
function update(reader: ReaderId, change: (list: ReadingProgress[]) => ReadingProgress[]): Promise<void> {
  const work = queue.then(async () => {
    const list = change(await read(reader)).sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    await AsyncStorage.setItem(key(reader), JSON.stringify(list));
  });
  queue = work.catch(() => {});
  return work;
}
const replace = (list: ReadingProgress[], item: ReadingProgress) => [item, ...list.filter(other => other.novelId !== item.novelId)];

const uploading = new Map<number, Promise<void>>();
function upload(reader: number): Promise<void> {
  const running = uploading.get(reader);
  if (running) return running;
  const work = (async () => {
    for (;;) {
      const next = (await read(reader)).find(item => item.pending && item.lastChapterId);
      if (!next) return;
      const same = (item: ReadingProgress) => item.novelId === next.novelId && item.updatedAt === next.updatedAt;
      try {
        const { data } = await api.put<Remote>(`/reader/progress/${next.novelId}`, {
          chapterId: next.lastChapterId, scrollRatio: Number(next.scrollRatio) || 0, paragraphIndex: Number(next.paragraphIndex) || 0,
          paragraphOffset: Number(next.paragraphOffset) || 0, updatedAt: Date.parse(next.updatedAt),
        });
        await update(reader, list => list.map(item => same(item) ? { ...item, pending: false, completedChapterIds: data.completedChapterIds || [] } : item));
      } catch (error) {
        if ((error as { response?: { status?: number } }).response?.status !== 404) throw error;
        // Chương đã bị gỡ: bỏ mục này để các truyện khác vẫn đồng bộ được.
        await update(reader, list => list.filter(item => !same(item)));
      }
    }
  })().finally(() => uploading.delete(reader));
  uploading.set(reader, work);
  return work;
}

export const getReadingList = read;
export const getNovelProgress = async (reader: ReaderId, novelId: number) => (await read(reader)).find(item => item.novelId === novelId) || null;

export async function saveReadingProgress(reader: ReaderId, progress: ReadingProgress): Promise<void> {
  await update(reader, list => replace(list, { ...progress, completedChapterIds: list.find(item => item.novelId === progress.novelId)?.completedChapterIds || [], pending: reader !== null }));
  if (reader !== null) void upload(reader).catch(() => {});
}

/** Gửi vị trí còn chờ rồi lấy vị trí mới từ máy khác. Chỉ ghi các truyện có trong `novels`. */
export async function syncReadingProgress(reader: ReaderId, novels: Novel[]): Promise<void> {
  if (reader === null) return;
  await upload(reader);
  const { data } = await api.get<Remote[]>('/reader/progress');
  await update(reader, list => {
    for (const remote of data) {
      const novel = novels.find(item => item.id === remote.novelId);
      const local = list.find(item => item.novelId === remote.novelId);
      if (!novel || (local && (local.pending || Date.parse(local.updatedAt) > remote.updatedAt))) continue;
      const { chapterId, chapterIndex, updatedAt, ...position } = remote;
      list = replace(list, { ...position, novelTitle: novel.title, novelCover: novel.cover, novelGenre: novel.genre, authorName: authorName(novel),
        lastChapterId: chapterId, lastChapterIndex: chapterIndex, lastChapterTitle: novel.chapters?.find(chapter => chapter.id === chapterId)?.title || `Chương ${chapterIndex + 1}`,
        totalChapters: chapterCount(novel), updatedAt: new Date(updatedAt).toISOString(), pending: false });
    }
    return list;
  });
}

/** Chương khách đã đọc trên máy này đi theo tài khoản vừa đăng nhập; vị trí mới hơn được giữ. */
export async function adoptGuestProgress(reader: number): Promise<void> {
  const guest = await read(null);
  if (!guest.length) return;
  await update(reader, list => guest.reduce((all, item) => {
    const own = all.find(other => other.novelId === item.novelId);
    return own && Date.parse(own.updatedAt) >= Date.parse(item.updatedAt) ? all : replace(all, { ...item, completedChapterIds: own?.completedChapterIds || [], pending: true });
  }, list));
  await AsyncStorage.removeItem(key(null));
  void upload(reader).catch(() => {});
}

export async function markChapterCompleted(reader: ReaderId, novelId: number, chapterId: number): Promise<void> {
  await update(reader, list => list.map(item => item.novelId === novelId ? { ...item, completedChapterIds: [...new Set([...item.completedChapterIds, chapterId])] } : item));
}
export const forgetProgress = (reader: ReaderId, novelId: number) => update(reader, list => list.filter(item => item.novelId !== novelId));
export async function clearReadingProgress(reader: ReaderId): Promise<void> { await queue; await AsyncStorage.removeItem(key(reader)); }

export const isFinished = (item: ReadingProgress) => item.totalChapters > 0 && item.completedChapterIds.length >= item.totalChapters;
/** Phần truyện đã đi qua, từ 0 đến 1. */
export const readingRatio = (item: ReadingProgress) => Math.min(1, (item.lastChapterIndex + (Number(item.scrollRatio) || 0)) / Math.max(1, item.totalChapters));
