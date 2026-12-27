import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ImageUpload } from '@/components/content/ImageUpload';
import { RichContent } from '@/components/content/RichContent';
import { RichEditor } from '@/components/content/RichEditor';
import { AuthorGate } from '@/components/studio/AuthorGate';
import { ScheduleSheet } from '@/components/studio/ScheduleSheet';
import { useChapterDraft, type SaveIntent } from '@/components/studio/useChapterDraft';
import { VersionHistory } from '@/components/studio/VersionHistory';
import { Actions, Button, Card, Facts, Field, Notice, Screen, Sheet, TextButton, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Chapter } from '@/types';
import { confirmAction } from '@/utils/confirm';
import { plainText } from '@/utils/content';
import { chapterStatus } from '@/utils/novel';

const outcomes: Record<Chapter['status'], string> = { draft: 'Đã lưu bản nháp.', pending: 'Đã gửi chương vào hàng chờ duyệt.', scheduled: 'Đã lưu lịch đăng.', published: 'Đã cập nhật chương cho độc giả.' };

export default function ChapterEditorScreen() {
  return <AuthorGate><Editor /></AuthorGate>;
}

function Editor() {
  const params = useLocalSearchParams<{ novelId: string; chapterId?: string; volume?: string }>();
  const novelId = Number(params.novelId), chapterId = params.chapterId ? Number(params.chapterId) : undefined;
  const router = useRouter();
  const { user, hasRole } = useAuth();
  const { showToast } = useToast();
  const editor = useChapterDraft({ userId: user!.id, novelId, chapterId, volume: params.volume });
  const [open, setOpen] = useState<'preview' | 'schedule' | 'history' | null>(null);
  const { draft, chapter, change, busy } = editor;
  const admin = hasRole('admin'), status = chapter?.status || 'draft';
  const words = plainText(draft.content).trim().split(/\s+/).filter(Boolean).length;
  const locked = busy || !!editor.recovered;
  const save = async (intent: SaveIntent, release?: Date) => {
    const saved = await editor.save(intent, release);
    if (!saved) return;
    setOpen(null);
    showToast(intent === 'withdraw' ? 'Đã đưa chương về bản nháp.' : outcomes[saved.status]);
    if (!chapterId) router.replace({ pathname: '/studio/chapter/[novelId]', params: { novelId, chapterId: saved.id } });
  };
  const insertImage = (url: string) => change({ content: `${draft.content}<figure><img src="${url.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" /></figure>` });
  if (!editor.ready) return <Screen title="Soạn chương" loading={busy} error={editor.error} onRefresh={() => void editor.load()} />;
  return <Screen title={chapterId ? 'Sửa chương' : 'Chương mới'}>
    {editor.recovered && <Card>
      <Txt kind="strong">Trên máy còn bản chưa lưu của chương này.</Txt>
      <Txt muted lines={3}>{plainText(editor.recovered.content).trim() || editor.recovered.title}</Txt>
      <Actions><Button kind="primary" title="Viết tiếp bản trên máy" onPress={editor.takeRecovered} /><Button title="Bỏ bản này" onPress={editor.dropRecovered} /></Actions>
    </Card>}
    <Field label="Tên tập" maxLength={100} value={draft.volumeName} editable={!locked} onChangeText={volumeName => change({ volumeName })} />
    <Field label="Tiêu đề chương" maxLength={255} value={draft.title} editable={!locked} onChangeText={title => change({ title })} />
    <Facts items={[chapterStatus[status], `${words.toLocaleString('vi-VN')} từ`, editor.dirty ? 'Chưa lưu lên máy chủ' : chapter && 'Đã lưu', chapter?.scheduled_release && `Đăng lúc ${new Date(chapter.scheduled_release).toLocaleString('vi-VN')}`]} />
    <RichEditor disabled={locked} value={draft.content} onChange={content => change({ content })} />
    <ImageUpload label="Chèn ảnh" onChange={insertImage} />
    <Notice message={open ? '' : editor.error} />
    <Actions>
      {(status === 'draft' || status === 'published') && <Button kind="primary" title={status === 'published' ? 'Cập nhật chương' : admin ? 'Xuất bản chương' : 'Gửi duyệt'} disabled={locked || !editor.hasContent} onPress={() => void save('publish')} />}
      {status !== 'published' && <Button title={status === 'draft' ? 'Lưu nháp' : 'Lưu thay đổi'} disabled={locked || !editor.hasContent} onPress={() => void save('save')} />}
      {status !== 'published' && <Button icon="clock" title={chapter?.scheduled_release ? 'Đổi lịch đăng' : 'Hẹn giờ đăng'} disabled={locked || !editor.hasContent} onPress={() => setOpen('schedule')} />}
      {status !== 'draft' && <Button title={status === 'published' ? 'Ẩn về nháp' : 'Rút về nháp'} disabled={locked} onPress={() => confirmAction(status === 'published' ? 'Ẩn chương này khỏi độc giả?' : 'Rút chương về bản nháp?', 'Đưa về nháp', () => void save('withdraw'))} />}
    </Actions>
    <Actions>
      <TextButton title="Xem trước" onPress={() => setOpen('preview')} />
      {chapter && <TextButton title="Lịch sử phiên bản" disabled={locked} onPress={() => setOpen('history')} />}
    </Actions>
    <Sheet title="Xem trước" visible={open === 'preview'} onClose={() => setOpen(null)}><Txt kind="title">{draft.title}</Txt><RichContent html={draft.content} /></Sheet>
    <ScheduleSheet visible={open === 'schedule'} current={chapter?.scheduled_release} busy={busy} error={editor.error} needsApproval={!admin} onClose={() => setOpen(null)} onSubmit={time => void save('schedule', time)} />
    {chapter && <VersionHistory visible={open === 'history'} chapterId={chapter.id} draft={draft} onClose={() => setOpen(null)} onRestored={version => { editor.restored(version); setOpen(null); showToast('Đã khôi phục thành bản nháp.'); }} />}
  </Screen>;
}
