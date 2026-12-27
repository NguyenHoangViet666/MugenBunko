import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { api } from '../api/client';

const STORAGE_KEY = 'mugen_genres';
const defaults = ['Isekai', 'Fantasy', 'Romance', 'Sci-Fi', 'Slice of Life'];

interface Genres { genres: string[]; setGenres: (genres: string[]) => void }
const GenresContext = createContext<Genres | null>(null);

function stored(): string[] {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        return Array.isArray(saved) ? saved.filter(name => typeof name === 'string') : defaults;
    } catch { return defaults; }
}

export function GenresProvider({ children }: { children: ReactNode }) {
    const [genres, setState] = useState<string[]>(stored);
    const setGenres = useCallback((next: string[]) => {
        setState(next);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* Lần sau tải lại từ máy chủ. */ }
    }, []);
    useEffect(() => {
        const controller = new AbortController();
        api<Array<{ name: string }>>('/genres', { signal: controller.signal })
            .then(list => { if (Array.isArray(list)) setGenres(list.map(genre => genre.name)); })
            .catch(() => { /* Danh sách đã lưu vẫn dùng được khi mất mạng. */ });
        return () => controller.abort();
    }, [setGenres]);
    const value = useMemo(() => ({ genres, setGenres }), [genres, setGenres]);
    return <GenresContext.Provider value={value}>{children}</GenresContext.Provider>;
}

export function useGenres() {
    const value = useContext(GenresContext);
    if (!value) throw new Error('useGenres phải nằm trong GenresProvider');
    return value;
}
