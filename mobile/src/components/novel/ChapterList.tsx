import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, TextButton, Txt, usePalette } from '@/components/ui';
import { publishedChapters } from '@/services/api/novelService';
import type { Novel } from '@/types';

interface ChapterListProps { novel: Novel; currentId?: number; completedIds?: number[]; onOpen: (index: number) => void }

/** Mục lục chia theo tập, đánh dấu chương đã đọc và chương đang đọc. */
export function ChapterList({ novel, currentId, completedIds = [], onOpen }: ChapterListProps) {
  const palette = usePalette();
  const [newest, setNewest] = useState(false);
  const chapters = publishedChapters(novel).map((chapter, index) => ({ chapter, index }));
  if (newest) chapters.reverse();
  const volumes = [...new Set(chapters.map(item => item.chapter.volume_name))];
  if (!chapters.length) return <Txt muted>Tác giả chưa đăng chương nào.</Txt>;
  return <View style={{ gap: 14 }}>
    {chapters.length > 3 && <TextButton title={newest ? 'Xếp từ chương đầu' : 'Xếp từ chương mới nhất'} onPress={() => setNewest(value => !value)} />}
    {volumes.map(volume => <View key={volume}>
      <Txt kind="small" muted>{volume}</Txt>
      {chapters.filter(item => item.chapter.volume_name === volume).map(({ chapter, index }) => {
        const current = chapter.id === currentId, done = completedIds.includes(chapter.id);
        return <Pressable key={chapter.id} accessibilityRole="link" accessibilityLabel={`${chapter.title}${current ? ', đang đọc' : done ? ', đã đọc' : ''}`} onPress={() => onOpen(index)}
          style={({ pressed }) => [styles.row, { borderBottomColor: palette.border, opacity: pressed ? 0.6 : 1 }]}>
          <View style={{ flex: 1 }}><Txt kind={current ? 'strong' : 'body'} accent={current} muted={done && !current}>{chapter.title}</Txt>
            {!!chapter.word_count && <Txt kind="small" muted>{`${chapter.word_count.toLocaleString('vi-VN')} từ`}</Txt>}</View>
          {current ? <Txt kind="small" accent>Đang đọc</Txt> : done && <Icon name="check" size={16} color={palette.muted} />}
        </Pressable>;
      })}
    </View>)}
  </View>;
}

const styles = StyleSheet.create({ row: { minHeight: 52, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1 } });
