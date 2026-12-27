import { useState } from 'react';
import { View } from 'react-native';
import { RichContent } from '@/components/content/RichContent';
import { Actions, Button, Empty, Facts, List, Loading, Notice, Sheet, Txt } from '@/components/ui';
import { useResource } from '@/hooks/useResource';
import api from '@/services/api/client';
import { getChapter } from '@/services/api/novelService';
import { confirmAction } from '@/utils/confirm';
import type { StaffAction } from './useStaffAction';

export interface PendingChapter { id: number; title: string; novelTitle: string; authorName?: string; date: string }

export function PendingChapters({ chapters, staff }: { chapters: PendingChapter[]; staff: StaffAction }) {
  const [reading, setReading] = useState<PendingChapter | null>(null);
  if (!chapters.length) return <Empty icon="check" title="Không còn chương chờ duyệt">Chương mới gửi duyệt sẽ hiện ở đây.</Empty>;
  return <>
    <List>{chapters.map(chapter => <View key={chapter.id} style={{ gap: 8 }}>
      <View><Txt kind="strong">{chapter.title}</Txt><Facts items={[chapter.novelTitle, chapter.authorName, chapter.date]} /></View>
      <Actions><Button title="Đọc rồi duyệt" label={`Đọc ${chapter.title}`} onPress={() => setReading(chapter)} /></Actions>
    </View>)}</List>
    <Sheet title={reading?.title || ''} visible={!!reading} onClose={() => setReading(null)}>{reading && <Review chapter={reading} staff={staff} onDone={() => setReading(null)} />}</Sheet>
  </>;
}

function Review({ chapter, staff, onDone }: { chapter: PendingChapter; staff: StaffAction; onDone: () => void }) {
  const { data, loading, error, reload } = useResource(() => getChapter(chapter.id), [chapter.id]);
  const settle = async (action: 'approve' | 'reject', done: string) => { if (await staff.act(() => api.post(`/mod/chapters/${chapter.id}/action`, { action }), done)) onDone(); };
  return <>
    <Facts items={[chapter.novelTitle, chapter.authorName, data && `${(data.word_count || 0).toLocaleString('vi-VN')} từ`, data?.scheduled_release && `Hẹn đăng ${new Date(data.scheduled_release).toLocaleString('vi-VN')}`]} />
    <Notice message={error || staff.error} onRetry={error ? () => void reload() : undefined} />
    {loading && !data && <Loading />}
    {data && <>
      <RichContent html={data.content || '<p>Chương chưa có nội dung.</p>'} />
      <Actions>
        <Button kind="primary" title="Duyệt chương" busy={staff.busy} onPress={() => void settle('approve', 'Đã duyệt chương.')} />
        <Button title="Trả về nháp" disabled={staff.busy} onPress={() => confirmAction(`Trả “${chapter.title}” về bản nháp?`, 'Trả về', () => void settle('reject', 'Đã trả chương về nháp.'), 'Tác giả nhận thông báo và sửa rồi gửi lại.')} />
      </Actions>
    </>}
  </>;
}
