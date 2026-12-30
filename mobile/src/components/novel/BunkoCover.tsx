import { useId, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Mask, Path, Pattern, Rect, Stop } from 'react-native-svg';
import { COVER_INK, coverDesign, hasUploadedCover, type CoverDesign, type CoverNovel } from '../../../../shared/bunko';
import { assetUrl } from '@/services/api/client';
import { fonts } from '@/theme';

export const COVER_RATIO = 1.41;
const PAPER = '#efe7d8';
const PAPER_INK = '#4a4238';
const titleSize = { s: 0.13, m: 0.11, l: 0.096, xl: 0.086 };

/** Ảnh bìa tác giả tải lên, hoặc bìa bunko sinh từ thể loại và tên truyện. Mọi cỡ chữ tính theo bề rộng. */
export function BunkoCover({ novel, width, decorative = true, hideSeal = false }: { novel: CoverNovel; width: number; decorative?: boolean; hideSeal?: boolean }) {
  const [failed, setFailed] = useState('');
  const size = { width, height: Math.round(width * COVER_RATIO) };
  const access = decorative ? { 'aria-hidden': true, importantForAccessibility: 'no-hide-descendants' as const } : { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel: `Bìa truyện ${novel.title}` };
  if (hasUploadedCover(novel.cover) && failed !== novel.cover) {
    const cover = novel.cover;
    return <Image {...access} source={{ uri: assetUrl(cover) }} resizeMode="cover" onError={() => setFailed(cover)} style={[styles.book, size, { backgroundColor: '#8883' }]} />;
  }
  const art = coverDesign(novel);
  const full = width >= 120;
  const seal = width * (full ? 0.15 : width >= 72 ? 0.24 : 0.4);
  const text = (scale: number, extra: number) => ({ fontSize: width * scale, lineHeight: width * scale * extra, color: COVER_INK });
  return <View {...access} style={[styles.book, size, { backgroundColor: art.bg }]}>
    {width >= 60 && <CoverPattern design={art} {...size} />}
    <View style={[styles.spine, { width: width * 0.06 }]} />
    <View style={{ flex: 1, paddingTop: width * 0.07, paddingLeft: width * 0.12, paddingRight: width * 0.08 }}>
      {width >= 72 && <View style={styles.head}>
        <Text numberOfLines={1} allowFontScaling={false} style={[styles.label, text(0.06, 1.4)]}>{full ? art.label : ''}</Text>
        <View style={{ opacity: hideSeal ? 0 : 1 }}><Seal kanji={art.kanji} size={seal} /></View>
      </View>}
      {width >= 72 ? <Text numberOfLines={5} allowFontScaling={false} style={[text(titleSize[art.lengthClass], 1.28), { fontFamily: fonts.serifBold, marginTop: width * 0.04 }]}>{novel.title}</Text>
        : <View style={styles.middle}><Seal kanji={art.kanji} size={seal} /></View>}
      {full && !!art.author && <Text numberOfLines={1} allowFontScaling={false} style={[styles.author, text(0.055, 1.5), { marginBottom: width * 0.03 }]}>{art.author}</Text>}
    </View>
    <View style={[styles.obi, { height: size.height * 0.21, paddingHorizontal: width * 0.08, justifyContent: full ? 'space-between' : 'center' }]}>
      {width >= 36 && <Text allowFontScaling={false} style={{ fontFamily: fonts.kanji, color: art.bg, fontSize: width * (full ? 0.075 : 0.12), lineHeight: width * (full ? 0.11 : 0.17) }}>{art.obiJp}</Text>}
      {full && <View style={{ alignItems: 'flex-end' }}>
        <Text allowFontScaling={false} style={{ fontFamily: fonts.sansBold, color: art.bg, fontSize: width * 0.052, lineHeight: width * 0.075 }}>{art.obiVi}</Text>
        {!!art.chapters && <Text allowFontScaling={false} style={{ fontFamily: fonts.sans, color: PAPER_INK, fontSize: width * 0.05, lineHeight: width * 0.072 }}>{art.chapters}</Text>}
      </View>}
    </View>
  </View>;
}

function Seal({ kanji, size }: { kanji: string; size: number }) {
  return <View style={[styles.seal, { width: size, height: size }]}><Text allowFontScaling={false} style={{ fontFamily: fonts.kanji, color: COVER_INK, fontSize: size * 0.66, lineHeight: size * 0.94 }}>{kanji}</Text></View>;
}

/** Hoa văn chìm, hiện dần về phía obi. */
function CoverPattern({ design, width, height }: { design: CoverDesign; width: number; height: number }) {
  const id = useId().replace(/\W/g, '');
  const { pattern, bg } = design;
  return <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
    <Defs>
      <Pattern id={`p${id}`} patternUnits="userSpaceOnUse" width={pattern.width} height={pattern.height}>
        {pattern.shapes.map((shape, index) => <Path key={index} d={shape.d} fill={shape.filled ? bg : 'none'} stroke={COVER_INK} strokeOpacity={0.24} />)}
      </Pattern>
      <LinearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0.38" stopColor="#fff" stopOpacity={0} /><Stop offset="0.82" stopColor="#fff" stopOpacity={1} /></LinearGradient>
      <Mask id={`m${id}`} maskUnits="userSpaceOnUse" x={0} y={0} width={width} height={height}><Rect width={width} height={height} fill={`url(#g${id})`} /></Mask>
    </Defs>
    <Rect width={width} height={height} fill={`url(#p${id})`} mask={`url(#m${id})`} />
  </Svg>;
}

const styles = StyleSheet.create({
  book: { borderRadius: 2, overflow: 'hidden' },
  spine: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,.22)', borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,.1)' },
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  label: { flex: 1, opacity: 0.85, fontFamily: fonts.sansMedium },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  seal: { borderWidth: 1, borderColor: COVER_INK, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  author: { marginTop: 'auto', opacity: 0.85, fontFamily: fonts.sans },
  obi: { flexDirection: 'row', alignItems: 'center', backgroundColor: PAPER },
});
