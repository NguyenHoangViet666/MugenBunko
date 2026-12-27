import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Composer } from '@/components/discussion/Composer';
import { Invitation } from '@/components/discussion/Invitation';
import { Message } from '@/components/discussion/Message';
import { ReportSheet } from '@/components/discussion/ReportSheet';
import { Button, List, Section, TextButton, Txt, usePalette } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api/client';
import type { Comment } from '@/types';

export function Comments({ novelId, comments, onPosted }: { novelId: number; comments: Comment[]; onPosted: () => Promise<unknown> }) {
  const { user } = useAuth();
  const palette = usePalette();
  const [replyTo, setReplyTo] = useState<{ root: number; comment: Comment } | null>(null);
  const [reporting, setReporting] = useState<number | null>(null);
  const [shown, setShown] = useState(8);
  const threads = comments.filter(comment => comment.parent_id === null);
  const post = async (text: string, parentId?: number, replyToUserId?: number) => {
    await api.post(`/comments/${novelId}`, { text, parentId, replyToUserId });
    setReplyTo(null);
    await onPosted();
  };
  const row = (comment: Comment, root: number) => <Message username={comment.username} name={comment.displayname} seed={comment.avatarSeed} time={comment.created_at}
    actions={user && <><TextButton title="Trả lời" label={`Trả lời ${comment.displayname}`} onPress={() => setReplyTo({ root, comment })} />{comment.user_id !== user.id && <TextButton title="Báo cáo" label={`Báo cáo bình luận của ${comment.displayname}`} onPress={() => setReporting(comment.id)} />}</>}>{comment.text}</Message>;
  return <Section title="Bình luận">
    {user ? <Composer label="Bình luận của bạn" submit="Gửi bình luận" onSubmit={post} /> : <Invitation action="viết bình luận" />}
    {!threads.length && <Txt muted>Chưa có bình luận nào.</Txt>}
    <List>{threads.slice(0, shown).map(thread => <View key={thread.id} style={{ gap: 12 }}>
      {row(thread, thread.id)}
      <View style={[styles.replies, { borderLeftColor: palette.border }]}>
        {comments.filter(comment => comment.parent_id === thread.id).map(reply => <View key={reply.id}>{row(reply, thread.id)}</View>)}
        {replyTo?.root === thread.id && <Composer key={replyTo.comment.id} autoFocus label={`Trả lời ${replyTo.comment.displayname}`} submit="Gửi trả lời" initial={replyTo.comment.user_id === user?.id ? '' : `@${replyTo.comment.displayname} `}
          onCancel={() => setReplyTo(null)} onSubmit={text => post(text, thread.id, replyTo.comment.user_id)} />}
      </View>
    </View>)}</List>
    {threads.length > shown && <Button title="Xem thêm bình luận" onPress={() => setShown(value => value + 10)} />}
    <ReportSheet commentId={reporting} onClose={() => setReporting(null)} />
  </Section>;
}

const styles = StyleSheet.create({ replies: { marginLeft: 16, paddingLeft: 14, borderLeftWidth: 1, gap: 14 } });
