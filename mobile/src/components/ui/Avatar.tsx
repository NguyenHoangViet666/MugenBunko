import { useState } from 'react';
import { Image, View } from 'react-native';
import { SERVER_HOST } from '@/services/api/client';
import { Txt } from './Txt';

const hue = (text: string) => [...text].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)!) % 360, 7);

/** Ảnh tải lên, hoặc hình vẽ theo mã như trên web; không tải được thì hiện chữ cái đầu. */
export function Avatar({ seed, name, size = 40 }: { seed?: string | null; name?: string | null; size?: number }) {
  const value = seed || 'Default';
  const source = value.startsWith('/uploads') ? SERVER_HOST + value : /^(https?:|data:)/.test(value) ? value
    : `https://api.dicebear.com/7.x/adventurer/png?size=${size > 48 ? 192 : 96}&seed=${encodeURIComponent(value)}`;
  const [failed, setFailed] = useState('');
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (failed !== source) return <Image accessible={false} source={{ uri: source }} onError={() => setFailed(source)} style={[shape, { backgroundColor: '#8882' }]} />;
  return <View aria-hidden style={[shape, { backgroundColor: `hsl(${hue(name || value)}, 38%, 40%)`, alignItems: 'center', justifyContent: 'center' }]}>
    <Txt kind="strong" style={{ color: '#fff', fontSize: size * 0.42, lineHeight: size * 0.6 }}>{(name || value).trim().charAt(0).toLocaleUpperCase('vi') || '?'}</Txt>
  </View>;
}
