import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { api } from '../api/client';
import { authPath, paths } from '../app/paths';
import { useReadingSync } from '../hooks/useReadingSync';
import { useRecentNovels } from '../hooks/useRecentNovels';
import type { Novel, User } from '../types';
import { clearCache } from '../utils/sessionCache';
import { useFeedback } from './feedback';
import { useSession } from './session';

interface Reading {
    /** Truyện đọc gần đây cộng với những truyện đã mở trong phiên này. */
    novels: Novel[];
    /** Trang vừa tải xong truyện thì báo về đây để tiến độ đọc được đồng bộ. */
    rememberNovels: (novels: Novel[]) => void;
    sync: ReturnType<typeof useReadingSync>;
    startReading: (novelId: number, chapterIndex: number) => void;
    /** Lưu hoặc bỏ khỏi tủ sách; khách thì được mời đăng nhập. Trả về true khi đã đổi. */
    toggleBookmark: (novelId: number) => Promise<boolean>;
}
const ReadingContext = createContext<Reading | null>(null);
const MAX_REMEMBERED = 100;

/** Gộp theo mã truyện; bản tóm tắt trong danh sách không được đè lên bản đã có đủ mục lục. */
function merge(known: Novel[], incoming: Novel[]): Novel[] {
    const result = new Map(known.map(novel => [novel.id, novel]));
    for (const novel of incoming) {
        const previous = result.get(novel.id);
        if (previous && previous.detailsLoaded !== false && novel.detailsLoaded === false) continue;
        result.delete(novel.id);
        result.set(novel.id, novel);
    }
    return [...result.values()];
}

export function ReadingProvider({ children }: { children: ReactNode }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, updateUser } = useSession();
    const { showToast } = useFeedback();
    const owner = user?.id ?? null;
    const [seen, setSeen] = useState<{ owner: number | null; novels: Novel[] }>({ owner, novels: [] });
    const recent = useRecentNovels(user);
    const novels = useMemo(() => merge(recent, seen.owner === owner ? seen.novels : []), [recent, seen, owner]);
    const rememberNovels = useCallback((opened: Novel[]) => {
        setSeen(previous => ({ owner, novels: merge(previous.owner === owner ? previous.novels : [], opened).slice(-MAX_REMEMBERED) }));
    }, [owner]);
    const sync = useReadingSync(user, novels);

    const startReading = useCallback((novelId: number, chapterIndex: number) => { void navigate(paths.reader(novelId, chapterIndex)); }, [navigate]);
    const here = location.pathname + location.search;
    const toggleBookmark = useCallback(async (novelId: number) => {
        if (!user) { void navigate(authPath('login', here)); return false; }
        try {
            const data = await api<{ user: User }>(`/novels/${novelId}/bookmark`, { method: 'POST', body: {}, fallback: 'Chưa thể cập nhật tủ sách.' });
            clearCache('novels');
            updateUser({ ...user, ...data.user });
            showToast(data.user.bookmarks.includes(novelId) ? 'Đã lưu vào tủ sách.' : 'Đã bỏ khỏi tủ sách.');
            return true;
        } catch (error) { showToast((error as Error).message); return false; }
    }, [user, here, navigate, updateUser, showToast]);

    const value = useMemo(() => ({ novels, rememberNovels, sync, startReading, toggleBookmark }), [novels, rememberNovels, sync, startReading, toggleBookmark]);
    return <ReadingContext.Provider value={value}>{children}</ReadingContext.Provider>;
}

export function useReading() {
    const value = useContext(ReadingContext);
    if (!value) throw new Error('useReading phải nằm trong ReadingProvider');
    return value;
}
