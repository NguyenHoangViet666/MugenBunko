import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

export const themes = ['washi', 'charcoal', 'sepia'] as const;
export type Theme = typeof themes[number];
export const themeNames: Record<Theme, string> = { washi: 'Sáng (Washi)', charcoal: 'Tối (Charcoal)', sepia: 'Cổ điển (Sepia)' };

interface Preferences {
    theme: Theme;
    setTheme: (theme: string) => void;
    cycleTheme: () => void;
    readerFont: string;
    setReaderFont: (font: string) => void;
    readerFontSize: number;
    setReaderFontSize: (size: number) => void;
}
const PreferencesContext = createContext<Preferences | null>(null);

const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* Chỉ giữ cho phiên này. */ } };
const toTheme = (value: string | null): Theme => themes.find(theme => theme === value) || 'washi';

function applyTheme(theme: Theme) {
    for (const name of themes) document.body.classList.toggle(`theme-${name}`, name === theme);
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
    const [theme, setThemeState] = useState<Theme>(() => {
        const saved = toTheme(read('mugen_theme'));
        applyTheme(saved);
        return saved;
    });
    const [readerFont, setFontState] = useState(() => read('mugen_font') || 'font-serif');
    const [readerFontSize, setSizeState] = useState(() => Number(read('mugen_fontsize')) || 18);

    const setTheme = useCallback((value: string) => {
        const next = toTheme(value);
        setThemeState(next); applyTheme(next); write('mugen_theme', next);
    }, []);
    const cycleTheme = useCallback(() => setTheme(themes[(themes.indexOf(theme) + 1) % themes.length]), [setTheme, theme]);
    const setReaderFont = useCallback((font: string) => { setFontState(font); write('mugen_font', font); }, []);
    const setReaderFontSize = useCallback((size: number) => { setSizeState(size); write('mugen_fontsize', String(size)); }, []);

    const value = useMemo(() => ({ theme, setTheme, cycleTheme, readerFont, setReaderFont, readerFontSize, setReaderFontSize }),
        [theme, setTheme, cycleTheme, readerFont, setReaderFont, readerFontSize, setReaderFontSize]);
    return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
    const value = useContext(PreferencesContext);
    if (!value) throw new Error('usePreferences phải nằm trong PreferencesProvider');
    return value;
}
