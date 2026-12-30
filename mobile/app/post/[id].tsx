import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { categoryName, postImages, splitImages } from '../../../shared/forum';
import { Composer } from '@/components/discussion/Composer';
import { Invitation } from '@/components/discussion/Invitation';
import { Message } from '@/components/discussion/Message';
import { PostText } from '@/components/discussion/PostText';
import { Actions, Button, List, Notice, Screen, Section, TextButton, Txt, usePalette } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useResource } from '@/hooks/useResource';
import { useTask } from '@/hooks/useTask';
import api, { assetUrl } from '@/services/api/client';
import type { ForumPost, ForumReply } from '@/types';
import { confirmAction } from '@/utils/confirm';

export default function PostScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { user, hasRole } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const post = useResource(async () => (await api.get<ForumPost>(`/forum/posts/${id}`)).data, [id, user?.id]);
  const { busy, error, run } = useTask();
  const { data } = post;
  if (!data) return <Screen title="Bài viết" loading={post.loading} error={post.error} onRefresh={() => void post.reload()} />;
  const like = () => run(async () => {
    if (!user) { router.push('/login'); return; }
    const { data: result } = await api.post<{ liked: boolean }>(`/forum/posts/${id}/like`, {});
    post.setData({ ...data, is_liked: result.liked, likes_count: Math.max(0, Number(data.likes_count || 0) + (result.liked ? 1 : -1)) });
  });
  const remove = () => run(async () => { await api.delete(`/forum/posts/${id}`); showToast('Đã xóa bài viết.'); if (router.canGoBack()) router.back(); else router.replace('/community'); });
  const restrict = () => run(async () => {
    const { data: result } = await api.put<{ restrictComments: boolean }>(`/forum/posts/${id}/restrict-comments`, { restrict: !data.restrictComments });
    post.setData({ ...data, restrictComments: result.restrictComments });
  });
  const locked = !!data.restrictComments && !hasRole('admin', 'moderator');
  return <Screen title={categoryName(data.category)} loading={post.loading} error={post.error} onRefresh={() => void post.reload()}>
    <Message username={data.author_username} name={data.author_displayname} seed={data.author_avatar_seed} time={data.created_at}><Txt kind="title">{data.title}</Txt></Message>
    <PostText source={splitImages(data.content).text} />
    {postImages(data).map(url => <PostImage key={url} url={url} />)}
    <Notice message={error} />
    <Actions>
      <Button icon="heart" filled={!!data.is_liked} title={`${data.is_liked ? 'Đã thích' : 'Thích'} (${data.likes_count || 0})`} label={data.is_liked ? 'Bỏ thích' : 'Thích'} disabled={busy} onPress={() => void like()} />
      {hasRole('admin') && <Button icon="lock" title={data.restrictComments ? 'Mở bình luận' : 'Khóa bình luận'} disabled={busy} onPress={() => void restrict()} />}
      {(data.author_id === user?.id || hasRole('admin')) && <Button kind="danger" icon="trash" title="Xóa bài" disabled={busy} onPress={() => confirmAction('Xóa bài viết này?', 'Xóa', () => void remove(), 'Bình luận trong bài cũng mất theo.')} />}
    </Actions>
    <Replies post={data} locked={locked} onPosted={post.reload} />
  </Screen>;
}

function Replies({ post, locked, onPosted }: { post: ForumPost; locked: boolean; onPosted: () => Promise<unknown> }) {
  const { user } = useAuth();
  const palette = usePalette();
  const [replyTo, setReplyTo] = useState<{ root: number; reply: ForumReply } | null>(null);
  const send = async (text: string, parentId?: number, replyToUserId?: number) => {
    await api.post(`/forum/posts/${post.id}/comments`, { text, parentId, replyToUserId });
    setReplyTo(null);
    await onPosted();
  };
  const name = (reply: ForumReply) => reply.author_displayname || reply.author_username || 'Người dùng';
  const row = (reply: ForumReply, root: number) => <Message username={reply.author_username} name={name(reply)} seed={reply.author_avatar_seed} time={reply.created_at}
    actions={user && !locked && <TextButton title="Trả lời" label={`Trả lời ${name(reply)}`} onPress={() => setReplyTo({ root, reply })} />}><PostText source={reply.text} /></Message>;
  return <Section title="Bình luận">
    {locked ? <Txt muted>Bài này chỉ cho người điều hành bình luận.</Txt> : user ? <Composer label="Bình luận" submit="Gửi bình luận" onSubmit={send} /> : <Invitation action="bình luận" />}
    {!post.comments?.length && <Txt muted>Chưa có bình luận nào.</Txt>}
    <List>{(post.comments || []).map(root => <View key={root.id} style={{ gap: 12 }}>{row(root, root.id)}
      <View style={[styles.replies, { borderLeftColor: palette.border }]}>{root.replies?.map(reply => <View key={reply.id}>{row(reply, root.id)}</View>)}
        {replyTo?.root === root.id && <Composer key={replyTo.reply.id} autoFocus label={`Trả lời ${name(replyTo.reply)}`} submit="Gửi trả lời" initial={replyTo.reply.user_id === user?.id ? '' : `@${name(replyTo.reply)} `} onCancel={() => setReplyTo(null)} onSubmit={text => send(text, root.id, replyTo.reply.user_id)} />}</View>
    </View>)}</List>
  </Section>;
}

function PostImage({ url }: { url: string }) {
  const palette = usePalette();
  const [ratio, setRatio] = useState(1.5);
  return <Image accessibilityLabel="Ảnh trong bài" source={{ uri: assetUrl(url) }} onLoad={event => { const { width, height } = event.nativeEvent.source || {}; if (width && height) setRatio(width / height); }} style={{ width: '100%', aspectRatio: ratio, borderRadius: 4, backgroundColor: palette.groove }} />;
}

const styles = StyleSheet.create({ replies: { marginLeft: 16, paddingLeft: 14, borderLeftWidth: 1, gap: 14 } });
