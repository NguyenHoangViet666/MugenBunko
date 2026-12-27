import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, api, errorMessage, fetchWithAuth, API_BASE } from '../api/client';
import { useReading } from '../state/reading';
import { useSession } from '../state/session';
import type { Novel } from '../types';
import { fetchArrayPages } from '../utils/pagedFetch';
import { readCache, writeCache } from '../utils/sessionCache';

const pending = new Map<string, Promise<Novel>>();

/** Tải một truyện kèm mục lục; nhiều nơi cùng hỏi một lúc thì chỉ gọi máy chủ một lần. */
function loadNovel(id: number, owner: string, fresh: boolean): Promise<Novel> {
    const part = `${owner}:detail:${id}`;
    if (!fresh) {
        const cached = readCache<Novel>('novels', part);
        if (cached) return Promise.resolve(cached);
        const running = pending.get(part);
        if (running) return running;
    }
    const task = api<Novel>(`/novels/${id}`, { fallback: 'Không thể tải tác phẩm.' })
        .then(novel => { writeCache('novels', novel, part); return novel; })
        .finally(() => { if (pending.get(part) === task) pending.delete(part); });
    pending.set(part, task);
    return task;
}

interface Loaded<T> { data: T; error: string; loading: boolean }

export function useNovel(id: number) {
    const { user } = useSession();
    const { rememberNovels } = useReading();
    const owner = String(user?.id || 'guest');
    const sequence = useRef(0);
    const [state, setState] = useState<Loaded<Novel | null> & { missing: boolean }>({ data: null, error: '', loading: true, missing: false });
    const load = useCallback(async (fresh = false) => {
        const turn = ++sequence.current;
        setState(previous => ({ ...previous, data: previous.data?.id === id ? previous.data : null, loading: true, error: '', missing: false }));
        try {
            const novel = await loadNovel(id, owner, fresh);
            if (turn !== sequence.current) return;
            setState({ data: novel, error: '', loading: false, missing: false });
            rememberNovels([novel]);
        } catch (error) {
            if (turn !== sequence.current) return;
            setState(previous => ({ data: previous.data, error: errorMessage(error), loading: false, missing: error instanceof ApiError && error.status === 404 }));
        }
    }, [id, owner, rememberNovels]);
    useEffect(() => { void load(); return () => { sequence.current++; }; }, [load]);
    return { novel: state.data, loading: state.loading, error: state.error, missing: state.missing, reload: load };
}

/** Danh sách truyện đầy đủ của một trang. Để null khi trang chưa biết cần tải gì. */
export function useNovelList(query: { scope?: 'mine' | 'library'; author?: string } | null) {
    const { user } = useSession();
    const { rememberNovels } = useReading();
    const params = query ? new URLSearchParams(Object.entries(query).filter(([, value]) => value) as string[][]).toString() : null;
    const part = `${user?.id || 'guest'}:list:${params}`;
    const sequence = useRef(0);
    const [state, setState] = useState<Loaded<Novel[]> & { part: string }>({ data: [], error: '', loading: true, part });
    const publish = useCallback((novels: Novel[]) => {
        setState({ data: novels, error: '', loading: false, part });
        rememberNovels(novels);
    }, [part, rememberNovels]);
    const load = useCallback(async (fresh = false) => {
        if (params === null) return;
        const turn = ++sequence.current;
        const cached = fresh ? null : readCache<Novel[]>('novels', part);
        setState(previous => ({ data: previous.part === part ? previous.data : [], error: '', loading: true, part }));
        try {
            const novels = cached || await fetchArrayPages<Novel>(fetchWithAuth, `${API_BASE}/novels?${params}`);
            writeCache('novels', novels, part);
            if (turn === sequence.current) publish(novels);
        } catch (error) {
            if (turn === sequence.current) setState(previous => ({ ...previous, loading: false, error: errorMessage(error, 'Không thể kết nối đến thư viện.') }));
        }
    }, [params, part, publish]);
    useEffect(() => { void load(); return () => { sequence.current++; }; }, [load]);
    return { novels: state.data, loading: state.loading, error: state.error, reload: load, setNovels: publish };
}
