import { useState } from 'react';
import { Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { parseText } from '../../../../shared/forum';
import { Txt, usePalette } from '@/components/ui';
import { fonts } from '@/theme';

/** Nội dung bài diễn đàn: đậm, nghiêng, liên kết, thẻ và phần spoil phải bấm mới hiện. */
export function PostText({ source }: { source: string }) {
  return <Txt selectable style={{ fontSize: 16, lineHeight: 26 }}><Parts source={source} /></Txt>;
}

function Parts({ source }: { source: string }) {
  const router = useRouter();
  return <>{parseText(source).map((part, index) => {
    switch (part.kind) {
      case 'spoiler': return <Spoiler key={index} source={part.text} />;
      case 'bold': return <Txt key={index} style={{ fontFamily: fonts.sansBold, fontSize: 16, lineHeight: 26 }}><Parts source={part.text} /></Txt>;
      case 'italic': return <Txt key={index} style={{ fontStyle: 'italic', fontSize: 16, lineHeight: 26 }}><Parts source={part.text} /></Txt>;
      case 'hashtag': return <Txt key={index} accent accessibilityRole="link" onPress={() => router.push({ pathname: '/community', params: { q: part.text } })} style={{ fontSize: 16, lineHeight: 26 }}>{part.text}</Txt>;
      case 'link': return <Txt key={index} accent accessibilityRole="link" onPress={() => void Linking.openURL(part.url).catch(() => {})} style={{ textDecorationLine: 'underline', fontSize: 16, lineHeight: 26 }}>{part.text}</Txt>;
      default: return part.text;
    }
  })}</>;
}

function Spoiler({ source }: { source: string }) {
  const palette = usePalette();
  const [open, setOpen] = useState(false);
  if (open) return <Parts source={source} />;
  return <Txt accessibilityRole="button" onPress={() => setOpen(true)} style={{ backgroundColor: palette.groove, textDecorationLine: 'underline', fontSize: 16, lineHeight: 26 }}> Hiện phần spoil </Txt>;
}
