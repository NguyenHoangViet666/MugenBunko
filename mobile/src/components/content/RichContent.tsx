import { Fragment, useState, type ReactNode } from 'react';
import { Image, Linking, StyleSheet, Text, View, type TextStyle } from 'react-native';
import { assetUrl } from '@/services/api/client';
import { fonts, usePalette } from '@/theme';
import { contentBlocks, plainText } from '@/utils/content';

interface Voice { bold: boolean; italic: boolean; serif: boolean }
const family = ({ bold, italic, serif }: Voice) => !serif ? (bold ? fonts.sansBold : fonts.sans)
  : bold ? (italic ? fonts.serifBoldItalic : fonts.serifBold) : italic ? fonts.serifItalic : fonts.serif;

// Thẻ đóng cuối đoạn mà để lại thì plainText biến nó thành dòng trống thừa.
const BLOCK_END = /(?:\s*<\/(?:p|div|h[1-6]|li|blockquote|figure)>)+\s*$/i;

/** Chữ đậm, nghiêng, gạch chân và liên kết trong một đoạn; thẻ lồng nhau vẫn giữ đủ kiểu. */
function inline(html: string, voice: Voice): ReactNode[] {
  const result: ReactNode[] = [];
  let end = 0;
  for (const match of html.matchAll(/<(strong|b|em|i|u|s|a)\b([^>]*)>([\s\S]*?)<\/\1>/gi)) {
    result.push(plainText(html.slice(end, match.index)));
    const tag = match[1].toLowerCase();
    const href = match[2].match(/href=["'](https?:\/\/[^"']+)["']/i)?.[1];
    const next = { ...voice, bold: voice.bold || tag === 'strong' || tag === 'b', italic: voice.italic || tag === 'em' || tag === 'i' };
    const style: TextStyle = { fontFamily: family(next), fontStyle: next.italic && !voice.serif ? 'italic' : 'normal' };
    if (tag === 's') style.textDecorationLine = 'line-through';
    if (tag === 'u' || tag === 'a') style.textDecorationLine = 'underline';
    result.push(<Text key={match.index} style={style} accessibilityRole={href ? 'link' : undefined} onPress={href ? () => void Linking.openURL(plainText(href)).catch(() => {}) : undefined}>{inline(match[3], next)}</Text>);
    end = match.index + match[0].length;
  }
  result.push(plainText(html.slice(end)));
  return result;
}

function Illustration({ source }: { source: string }) {
  const [ratio, setRatio] = useState(1.5);
  return <Image accessibilityLabel="Minh họa" source={{ uri: assetUrl(source) }} resizeMode="contain" style={{ width: '100%', aspectRatio: ratio, marginVertical: 12 }}
    onLoad={event => { const { width, height } = event.nativeEvent.source || {}; if (width && height) setRatio(width / height); }} />;
}

interface RichContentProps { html: string; size?: number; spacing?: number; serif?: boolean; /** Vị trí từng đoạn, để trang đọc quay lại đúng chỗ. */ onBlockLayout?: (index: number, y: number, height: number) => void }

/** Nội dung chương dạng HTML đã được máy chủ lọc, vẽ bằng thành phần của máy. */
export function RichContent({ html, size = 17, spacing = 1.75, serif = true, onBlockLayout }: RichContentProps) {
  const palette = usePalette();
  return <View>{contentBlocks(html).map((block, index) => {
    const heading = /^<h[1-6]/i.test(block);
    const voice = { bold: heading, italic: false, serif };
    const fontSize = heading ? size + 4 : size;
    const images = [...block.matchAll(/<img\b[^>]*src=["']([^"']+)["'][^>]*>/gi)].map(match => plainText(match[1]));
    return <View key={index} onLayout={event => onBlockLayout?.(index, event.nativeEvent.layout.y, event.nativeEvent.layout.height)}
      style={[styles.block, /^<blockquote/i.test(block) && { paddingLeft: 14, borderLeftWidth: 2, borderLeftColor: palette.border }]}>
      {!!plainText(block).trim() && <Text selectable style={{ color: palette.text, fontFamily: family(voice), fontSize, lineHeight: fontSize * (heading ? 1.4 : spacing) }}>
        {/^<li/i.test(block) ? '•  ' : ''}{inline(block.replace(BLOCK_END, ''), voice).map((part, key) => <Fragment key={key}>{part}</Fragment>)}</Text>}
      {images.map((source, key) => <Illustration key={key} source={source} />)}
    </View>;
  })}</View>;
}

const styles = StyleSheet.create({ block: { paddingBottom: 16 } });
