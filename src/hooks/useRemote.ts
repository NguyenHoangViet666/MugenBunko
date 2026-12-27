import { useCallback, useEffect, useRef, useState } from 'react';
import { api, apiPage, errorMessage } from '../api/client';
import { readCache, writeCache } from '../utils/sessionCache';
import type { CacheName } from '../utils/sessionCache';

interface Options {
    fallback?: string;
    /** Giữ kết quả trong bộ nhớ đệm ngắn hạn; part tách dữ liệu của từng người dùng. */
    cache?: { name: CacheName; part?: string };
    /** Danh sách chia trang: data là { items, total, hasMore }. */
    paged?: boolean;
}

/** Tải JSON từ một đường dẫn API khi trang mở, kèm trạng thái đang tải, lỗi và thử lại. path = null: chưa tải. */
export function useRemote<T>(path: string | null, { fallback, cache, paged }: Options = {}) {
    const [state, setState] = useState<{ path: string | null; data: T | null; error: string; loading: boolean }>({ path, data: null, error: '', loading: path !== null });
    const sequence = useRef(0);
    const name = cache?.name;
    const part = cache?.part;
    const load = useCallback(async (fresh = false) => {
        const turn = ++sequence.current;
        if (path === null) { setState({ path, data: null, error: '', loading: false }); return; }
        const cached = name && !fresh ? readCache<T>(name, part) : null;
        if (cached !== null) { setState({ path, data: cached, error: '', loading: false }); return; }
        setState(previous => ({ path, data: previous.path === path ? previous.data : null, error: '', loading: true }));
        try {
            const data = paged ? await apiPage(path, { fallback }) as T : await api<T>(path, { fallback });
            if (turn !== sequence.current) return;
            if (name) writeCache(name, data, part);
            setState({ path, data, error: '', loading: false });
        } catch (error) {
            if (turn === sequence.current) setState(previous => ({ ...previous, loading: false, error: errorMessage(error) }));
        }
    }, [path, fallback, name, part, paged]);
    useEffect(() => { void load(); return () => { sequence.current++; }; }, [load]);
    const setData = useCallback((data: T) => setState(previous => ({ ...previous, data })), []);
    const current = state.path === path;
    return { data: current ? state.data : null, error: current ? state.error : '', loading: current ? state.loading : path !== null, reload: load, setData };
}
