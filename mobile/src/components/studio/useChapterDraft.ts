import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTask } from '@/hooks/useTask';
import api, { InputError } from '@/services/api/client';
import { getChapter } from '@/services/api/novelService';
import type { Chapter } from '@/types';
import { plainText } from '@/utils/content';

export interface ChapterDraft { title: string; volumeName: string; content: string }
/** save: giữ nguyên trạng thái; publish: gửi duyệt hoặc đăng; schedule: hẹn giờ; withdraw: rút về nháp. */
export type SaveIntent = 'save' | 'publish' | 'schedule' | 'withdraw';

const targets = { publish: 'published', schedule: 'scheduled', withdraw: 'draft' } as const;
const same = (a: ChapterDraft, b: ChapterDraft) => a.title === b.title && a.volumeName === b.volumeName && a.content === b.content;
const fieldsOf = (chapter: Chapter): ChapterDraft => ({ title: chapter.title, volumeName: chapter.volume_name, content: chapter.content || '' });
const hasContent = (draft: ChapterDraft) => !!plainText(draft.content).trim() || /<img\b/i.test(draft.content);

interface Options { userId: number; novelId: number; chapterId?: number; volume?: string }

/** Một chương đang soạn. Chữ chưa lưu luôn có bản sao trong máy, kể cả khi thoát app giữa chừng. */
export function useChapterDraft({ userId, novelId, chapterId, volume = 'Tập 1' }: Options) {
  const key = `mugen_draft_${userId}_${novelId}_${chapterId || 'new'}`;
  const [draft, setDraft] = useState<ChapterDraft>({ title: '', volumeName: volume, content: '' });
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [ready, setReady] = useState(false);
  const [recovered, setRecovered] = useState<ChapterDraft | null>(null);
  const latest = useRef(draft);
  const saved = useRef(draft);
  const { busy, error, run } = useTask();

  const adopt = useCallback((fields: ChapterDraft, source: Chapter | null) => { latest.current = saved.current = fields; setDraft(fields); setChapter(source); }, []);
  const backUp = useCallback(() => same(latest.current, saved.current) ? AsyncStorage.removeItem(key) : AsyncStorage.setItem(key, JSON.stringify(latest.current)), [key]);
  const load = useCallback(() => run(async () => {
    const [local, server] = await Promise.all([AsyncStorage.getItem(key), chapterId ? getChapter(chapterId) : null]);
    if (server && server.novel_id !== novelId) throw new InputError('Chương này không thuộc truyện đang mở.');
    const start = server ? fieldsOf(server) : { title: '', volumeName: volume, content: '' };
    const backup = readBackup(local);
    adopt(start, server);
    setRecovered(backup && !same(backup, start) ? backup : null);
    setReady(true);
  }), [adopt, chapterId, key, novelId, run, volume]);

  useEffect(() => { setReady(false); void load(); }, [load]);
  useEffect(() => {
    // Đang chờ tác giả chọn giữa hai bản thì chưa ghi đè bản trong máy.
    if (!ready || recovered) return;
    const timer = setTimeout(() => void backUp().catch(() => {}), 500);
    return () => { clearTimeout(timer); void backUp().catch(() => {}); };
  }, [backUp, draft, ready, recovered]);

  const change = useCallback((fields: Partial<ChapterDraft>) => { latest.current = { ...latest.current, ...fields }; setDraft(latest.current); }, []);

  /** Trả về mã chương khi lưu xong. */
  const save = async (intent: SaveIntent, release?: Date): Promise<{ id: number; status: Chapter['status'] } | null> => {
    let result: { id: number; status: Chapter['status'] } | null = null;
    await run(async () => {
      const current = { title: latest.current.title.trim(), volumeName: latest.current.volumeName.trim(), content: latest.current.content };
      if (!current.volumeName) throw new InputError('Nhập tên tập.');
      if (!current.title) throw new InputError('Nhập tiêu đề chương.');
      if (intent !== 'withdraw' && !hasContent(current)) throw new InputError('Chương chưa có nội dung.');
      const { data } = await api.post<Chapter & { chapterId: number }>('/chapters', {
        ...current, novelId, source: 'save', status: intent === 'save' ? chapter?.status || 'draft' : targets[intent],
        ...(chapter ? { id: chapter.id, baseDraft: saved.current, preserveStatus: intent === 'save' } : {}),
        ...(release ? { scheduledRelease: release.toISOString() } : {}),
      });
      await AsyncStorage.removeItem(key);
      if (chapter) adopt(fieldsOf(data), { ...chapter, ...data, id: chapter.id }); else saved.current = latest.current;
      result = { id: data.chapterId, status: data.status };
    });
    return result;
  };

  return {
    draft, change, chapter, ready, busy, error, load, save,
    dirty: !same(draft, saved.current), hasContent: hasContent(draft),
    recovered,
    takeRecovered: () => { if (recovered) change(recovered); setRecovered(null); },
    dropRecovered: () => { setRecovered(null); void AsyncStorage.removeItem(key); },
    restored: (version: Chapter) => adopt(fieldsOf(version), version),
  };
}

function readBackup(text: string | null): ChapterDraft | null {
  try {
    const value = JSON.parse(text || 'null');
    return value && [value.title, value.volumeName, value.content].every(field => typeof field === 'string') ? { title: value.title, volumeName: value.volumeName, content: value.content } : null;
  } catch { return null; }
}
