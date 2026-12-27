import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AuthorGate } from '@/components/studio/AuthorGate';
import { NovelForm } from '@/components/studio/NovelForm';
import { Actions, Button, Card, Facts, Field, IconButton, List, Notice, Screen, Section, TextButton, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useResource } from '@/hooks/useResource';
import { useTask } from '@/hooks/useTask';
import api, { InputError } from '@/services/api/client';
import { getNovel } from '@/services/api/novelService';
import { confirmAction } from '@/utils/confirm';
import { averageStars, chapterStatus, readCount } from '@/utils/novel';

export default function StudioNovelScreen() {
  return <AuthorGate><NovelDesk /></AuthorGate>;
}

function NovelDesk() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const router = useRouter();
  const { user, hasRole } = useAuth();
  const { showToast } = useToast();
  const { busy, error, run } = useTask();
  const [editing, setEditing] = useState(false);
  const resource = useResource(async () => {
    const novel = await getNovel(id);
    if (novel.author_id !== user?.id && !hasRole('admin')) throw new InputError('Truyện này không phải của bạn.');
    return novel;
  }, [id, user?.id]);
  const novel = resource.data;
  const chapters = novel?.chapters || [];
  const volumes = [...new Set(chapters.map(chapter => chapter.volume_name))];
  const write = (volume?: string) => router.push({ pathname: '/studio/chapter/[novelId]', params: { novelId: id, ...(volume ? { volume } : {}) } });
  const change = (action: () => Promise<unknown>, done: string) => void run(async () => { await action(); showToast(done); await resource.reload(); });
  const removeNovel = () => confirmAction(`Xóa “${novel!.title}”?`, 'Xóa truyện', () => void run(async () => {
    await api.delete(`/novels/${id}`, { data: { reason: 'Tác giả tự xóa trong studio.' } });
    showToast('Đã xóa truyện.');
    router.replace('/studio');
  }), 'Mọi chương, bình luận và đánh giá đều bị xóa. Không lấy lại được.');
  return <Screen title={novel?.title || 'Truyện của tôi'} loading={resource.loading} error={resource.error} onRefresh={() => void resource.reload()}>
    <Notice message={error} />
    {novel && <>
      <Facts items={[readCount(novel), `${novel.bookmarksCount || 0} lượt lưu`, averageStars(novel) && `${averageStars(novel)} sao`]} />
      <Actions>
        <Button kind="primary" icon="pen" title="Viết chương" onPress={() => write(volumes.at(-1))} />
        <Button title="Sửa thông tin" onPress={() => setEditing(true)} />
        <Button title="Xem trang truyện" onPress={() => router.push(`/novel/${id}`)} />
      </Actions>
      {volumes.map(volume => <Card key={volume}>
        <Txt kind="heading">{volume}</Txt>
        <List>{chapters.filter(chapter => chapter.volume_name === volume).map(chapter => <View key={chapter.id} style={styles.chapter}>
          <Pressable accessibilityRole="link" accessibilityLabel={`Sửa ${chapter.title}`} onPress={() => router.push({ pathname: '/studio/chapter/[novelId]', params: { novelId: id, chapterId: chapter.id } })} style={{ flex: 1 }}>
            <Txt>{chapter.title}</Txt>
            <Facts items={[chapterStatus[chapter.status], `${(chapter.word_count || 0).toLocaleString('vi-VN')} từ`, chapter.scheduled_release && `Đăng lúc ${new Date(chapter.scheduled_release).toLocaleString('vi-VN')}`]} />
          </Pressable>
          <IconButton icon="trash" label={`Xóa ${chapter.title}`} disabled={busy} onPress={() => confirmAction(`Xóa “${chapter.title}”?`, 'Xóa chương', () => change(() => api.delete(`/chapters/${chapter.id}`), 'Đã xóa chương.'), 'Lịch sử bản thảo của chương cũng bị xóa.')} />
        </View>)}</List>
        <Actions>
          <TextButton title="Viết tiếp tập này" label={`Viết tiếp ${volume}`} onPress={() => write(volume)} />
          <TextButton danger title="Xóa cả tập" label={`Xóa ${volume}`} disabled={busy} onPress={() => confirmAction(`Xóa ${volume} và mọi chương trong đó?`, 'Xóa tập', () => change(() => api.post('/chapters/delete-volume', { novelId: id, volumeName: volume }), 'Đã xóa tập.'))} />
        </Actions>
      </Card>)}
      {!chapters.length && <Txt muted>Chưa có chương nào. Bấm “Viết chương” để bắt đầu.</Txt>}
      <Announce novelId={id} />
      <TextButton danger title="Xóa truyện" disabled={busy} onPress={removeNovel} />
      <NovelForm novel={novel} visible={editing} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); showToast('Đã lưu thông tin truyện.'); void resource.reload(); }} />
    </>}
  </Screen>;
}

function Announce({ novelId }: { novelId: number }) {
  const { showToast } = useToast();
  const [text, setText] = useState('');
  const { busy, error, run } = useTask();
  const send = () => run(async () => { await api.post('/announcements', { novelId, text: text.trim() }); setText(''); showToast('Đã nhắn độc giả.'); });
  return <Section title="Nhắn độc giả">
    <Notice message={error} />
    <Field label="Lời nhắn" placeholder="Lịch ra chương, tin về truyện" multiline maxLength={5000} value={text} onChangeText={setText} />
    <Button title="Đăng lời nhắn" busy={busy} disabled={!text.trim()} onPress={() => void send()} style={{ alignSelf: 'flex-start' }} />
  </Section>;
}

const styles = StyleSheet.create({ chapter: { flexDirection: 'row', alignItems: 'center', gap: 8 } });
