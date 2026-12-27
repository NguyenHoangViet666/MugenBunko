import type { ReactNode } from 'react';
import { ScrollViewStyleReset } from 'expo-router/html';
import { palettes } from '@/theme';

/** Khung HTML khi app chạy trong trình duyệt. Màu nền đặt sẵn để không chớp trắng lúc mở. */
export default function Root({ children }: { children: ReactNode }) {
  return <html lang="vi">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>MugenBunko</title>
      <ScrollViewStyleReset />
      <style dangerouslySetInnerHTML={{ __html: `body{background:${palettes.light.background}}@media(prefers-color-scheme:dark){body{background:${palettes.dark.background}}}` }} />
    </head>
    <body>{children}</body>
  </html>;
}
