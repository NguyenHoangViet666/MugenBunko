// Màu lấy từ src/styles/tokens.css của web để hai bên trông như một.
import { createContext, useContext } from 'react';
import { useAppColorScheme } from '@/context/PreferencesContext';

export interface Palette {
  text: string;
  /** Chữ phụ, vẫn đạt tương phản 4.5:1 trên nền và trên thẻ. */
  muted: string;
  background: string;
  card: string;
  /** Rãnh của nút chọn và nền nhấn nhẹ. */
  groove: string;
  border: string;
  /** Hồng sakura cho chữ và biểu tượng nhấn. */
  accent: string;
  accentSoft: string;
}

export const palettes: Record<'light' | 'dark', Palette> = {
  light: { text: '#2a2e30', muted: '#5f676e', background: '#faf8f5', card: '#ffffff', groove: '#f0ebe2', border: '#e2dbcf', accent: '#c2365a', accentSoft: '#fef0f3' },
  dark: { text: '#e2e2e7', muted: '#9aa1a8', background: '#121214', card: '#1c1c1f', groove: '#26262a', border: '#34343a', accent: '#e8708d', accentSoft: '#33202a' },
};

/** Trang đọc có màu giấy riêng: bọc phần đó lại để mọi thành phần bên trong đổi theo. */
export const PaletteOverride = createContext<Palette | null>(null);
export function usePalette(): Palette {
  const scheme = useAppColorScheme();
  return useContext(PaletteOverride) || palettes[scheme];
}

/** Mỗi độ đậm là một file riêng: Android không tự làm đậm chữ của font nạp thêm. */
export const fonts = {
  sans: 'BeVietnamPro-Regular',
  sansMedium: 'BeVietnamPro-Medium',
  sansBold: 'BeVietnamPro-SemiBold',
  serif: 'Literata-Regular',
  serifItalic: 'Literata-Italic',
  serifBold: 'Literata-SemiBold',
  serifBoldItalic: 'Literata-SemiBoldItalic',
  // Tạo lại khi thêm kanji: pyftsubset NotoSerifJP_700Bold.ttf --text="無限文庫…" --output-file=assets/fonts/MugenKanji-Bold.ttf
  kanji: 'MugenKanji',
};

export const fontFiles = {
  [fonts.sans]: require('@expo-google-fonts/be-vietnam-pro/400Regular/BeVietnamPro_400Regular.ttf'),
  [fonts.sansMedium]: require('@expo-google-fonts/be-vietnam-pro/500Medium/BeVietnamPro_500Medium.ttf'),
  [fonts.sansBold]: require('@expo-google-fonts/be-vietnam-pro/600SemiBold/BeVietnamPro_600SemiBold.ttf'),
  [fonts.serif]: require('@expo-google-fonts/literata/400Regular/Literata_400Regular.ttf'),
  [fonts.serifItalic]: require('@expo-google-fonts/literata/400Regular_Italic/Literata_400Regular_Italic.ttf'),
  [fonts.serifBold]: require('@expo-google-fonts/literata/600SemiBold/Literata_600SemiBold.ttf'),
  [fonts.serifBoldItalic]: require('@expo-google-fonts/literata/600SemiBold_Italic/Literata_600SemiBold_Italic.ttf'),
  [fonts.kanji]: require('../../assets/fonts/MugenKanji-Bold.ttf'),
};
