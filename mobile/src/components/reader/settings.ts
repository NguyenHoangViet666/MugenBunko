import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppColorScheme } from '@/context/PreferencesContext';
import { palettes, type Palette } from '@/theme';

export type Paper = 'washi' | 'sepia' | 'charcoal';
export interface ReaderSettings { paper: Paper | null; size: number; spacing: number; serif: boolean }

const KEY = 'mugen_reader_settings';
const defaults: ReaderSettings = { paper: null, size: 18, spacing: 1.75, serif: true };
export const papers: Record<Paper, Palette> = {
  washi: { ...palettes.light, background: '#fdfbf7' },
  sepia: { text: '#3d2f1f', muted: '#62584a', background: '#efe5cc', card: '#f9f3e3', groove: '#e3d6b6', border: '#cfbe97', accent: '#b3304f', accentSoft: '#f3dcd3' },
  charcoal: { ...palettes.dark, background: '#161618' },
};
const between = (value: unknown, low: number, high: number, fallback: number) => Number.isFinite(value) ? Math.min(high, Math.max(low, Number(value))) : fallback;

/** Cỡ chữ, giãn dòng, màu giấy: nhớ trên máy. Chưa chọn màu giấy thì theo giao diện sáng hoặc tối của app. */
export function useReaderSettings() {
  const dark = useAppColorScheme() === 'dark';
  const [settings, setSettings] = useState(defaults);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then(raw => {
      if (!raw) return;
      const saved = JSON.parse(raw);
      setSettings({ paper: saved.paper in papers ? saved.paper : null, size: between(saved.size, 14, 30, defaults.size), spacing: between(saved.spacing, 1.25, 2.5, defaults.spacing), serif: saved.serif !== false });
    }).catch(() => {});
  }, []);
  const change = useCallback((next: Partial<ReaderSettings>) => setSettings(current => {
    const settings = { ...current, ...next };
    void AsyncStorage.setItem(KEY, JSON.stringify(settings)).catch(() => {});
    return settings;
  }), []);
  const paper = settings.paper || (dark ? 'charcoal' : 'washi');
  return { settings, paper, palette: papers[paper], change };
}
