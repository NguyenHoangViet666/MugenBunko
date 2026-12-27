import { Text, type TextProps, type TextStyle } from 'react-native';
import { fonts, usePalette } from '@/theme';

type Kind = 'body' | 'strong' | 'small' | 'heading' | 'title' | 'display';

const kinds: Record<Kind, TextStyle> = {
  body: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 23 },
  strong: { fontFamily: fonts.sansBold, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 19 },
  heading: { fontFamily: fonts.serifBold, fontSize: 20, lineHeight: 28 },
  title: { fontFamily: fonts.serifBold, fontSize: 25, lineHeight: 33 },
  display: { fontFamily: fonts.serifBold, fontSize: 30, lineHeight: 38 },
};
const headings: Kind[] = ['heading', 'title', 'display'];

export interface TxtProps extends TextProps { kind?: Kind; muted?: boolean; accent?: boolean; lines?: number }

export function Txt({ kind = 'body', muted, accent, lines, style, ...props }: TxtProps) {
  const palette = usePalette();
  return <Text accessibilityRole={headings.includes(kind) ? 'header' : undefined} numberOfLines={lines} {...props}
    style={[kinds[kind], { color: accent ? palette.accent : muted ? palette.muted : palette.text }, style]} />;
}
