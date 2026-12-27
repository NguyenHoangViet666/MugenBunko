import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { channels } from '../../../../shared/forum';
import { ImageUpload } from '@/components/content/ImageUpload';
import { Button, Choices, Field, Notice, Sheet } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useTask } from '@/hooks/useTask';
import api from '@/services/api/client';

export function NewPostSheet({ visible, category, onClose, onPosted }: { visible: boolean; category: string; onClose: () => void; onPosted: () => void }) {
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const { busy, error, run } = useTask();
  const options = channels.filter(channel => channel.id !== 'announcement' || hasRole('admin', 'moderator')).map(({ id, name }) => [id as string, name] as const);
  const [channel, setChannel] = useState('general');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [image, setImage] = useState('');
  useEffect(() => { if (visible && options.some(([id]) => id === category)) setChannel(category); }, [visible, category]);
  const post = () => run(async () => {
    const { data } = await api.post<{ postId: number }>('/forum/posts', { title: title.trim(), content: content.trim(), category: channel, imageUrl: image || undefined });
    setTitle(''); setContent(''); setImage('');
    onPosted();
    showToast('Đã đăng bài.');
    router.push(`/post/${data.postId}`);
  });
  return <Sheet title="Bài viết mới" visible={visible} onClose={onClose}>
    <Notice message={error} />
    <Choices label="Chuyên mục" options={options} value={channel} onChange={setChannel} />
    <Field label="Tiêu đề" value={title} onChangeText={setTitle} maxLength={200} />
    <Field label="Nội dung" value={content} onChangeText={setContent} multiline maxLength={20000} style={{ minHeight: 200 }} hint="Viết **chữ đậm**, *chữ nghiêng*, #thẻ. Giấu tình tiết truyện trong [spoiler]…[/spoiler]." />
    <ImageUpload value={image} onChange={setImage} />
    <Button kind="primary" title="Đăng bài" busy={busy} disabled={!title.trim() || !content.trim()} onPress={() => void post()} />
  </Sheet>;
}
