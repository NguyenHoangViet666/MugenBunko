import { useCallback, useRef, useState } from 'react';
import { AppState, FlatList, Platform, StyleSheet, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SignInPrompt } from '@/components/account/AccountPage';
import { Button, Empty, Frame, Input, Loading, Notice, Screen, TopBar, Txt, usePalette } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useTask } from '@/hooks/useTask';
import api, { InputError } from '@/services/api/client';
import { getSocket, initializeSocket } from '@/services/socket/socketClient';

interface ChatMessage { id: number; sender_id: number; message_text: string; date?: string; created_at: string }
const PAGE = 100;
// Trên trình duyệt, ô nhiều dòng mặc định cao hai dòng.
const ONE_ROW: object = Platform.OS === 'web' ? { rows: 1 } : {};

export default function ChatScreen() {
  const { user } = useAuth();
  if (!user) return <Screen title="Tin nhắn"><SignInPrompt icon="forum" title="Cần đăng nhập">Đăng nhập để xem cuộc trò chuyện này.</SignInPrompt></Screen>;
  return <Conversation userId={user.id} />;
}

function Conversation({ userId }: { userId: number }) {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const friendId = Number(id);
  const palette = usePalette();
  const chat = useMessages(friendId);
  const [text, setText] = useState('');
  const { busy, error, run } = useTask();
  const list = useRef<FlatList<ChatMessage>>(null);
  const send = () => run(async () => {
    await chat.send(text.trim());
    setText('');
    list.current?.scrollToOffset({ offset: 0, animated: true });
  });
  return <Frame>
    <TopBar title={name || 'Tin nhắn'} />
    <View style={styles.notices}><Notice message={error || chat.error} onRetry={chat.error ? chat.reload : undefined} />{!chat.connected && chat.ready && <Txt kind="small" muted>Đang nối lại. Tin mới vẫn được kiểm tra mỗi 15 giây.</Txt>}</View>
    {!chat.ready ? <Loading /> : chat.messages.length === 0 ? <View style={{ flex: 1 }}><Empty icon="forum" title="Chưa có tin nhắn">Gửi lời chào đầu tiên.</Empty></View>
      : <FlatList ref={list} inverted data={chat.messages} keyExtractor={message => String(message.id)} contentContainerStyle={styles.list}
        ListFooterComponent={chat.more ? <Button title="Xem tin cũ hơn" onPress={chat.older} /> : null}
        renderItem={({ item }) => {
          const mine = item.sender_id === userId;
          return <View style={[styles.bubble, { alignSelf: mine ? 'flex-end' : 'flex-start', backgroundColor: mine ? palette.text : palette.card, borderColor: mine ? palette.text : palette.border }]}>
            <Txt selectable style={mine && { color: palette.card }}>{item.message_text}</Txt><Txt kind="small" muted={!mine} style={mine && { color: palette.card, opacity: 0.75 }}>{item.date || new Date(item.created_at).toLocaleString('vi-VN')}</Txt>
          </View>;
        }} />}
    <View style={[styles.composer, { borderTopColor: palette.border }]}>
      <View style={{ flex: 1 }}><Input accessibilityLabel="Tin nhắn" placeholder="Viết tin nhắn" value={text} onChangeText={setText} multiline {...ONE_ROW} maxLength={5000} style={{ minHeight: 46, maxHeight: 120 }} /></View>
      <Button kind="primary" title="Gửi" busy={busy} disabled={!text.trim()} onPress={() => void send()} />
    </View>
  </Frame>;
}

/** Tin nhắn với một người: nhận qua kết nối thời gian thực, mất kết nối thì hỏi lại định kỳ. */
function useMessages(friendId: number) {
  const { token } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [state, setState] = useState({ ready: false, more: false, connected: false });
  const started = useRef(false);
  const { error, run } = useTask();
  const merge = useCallback((items: ChatMessage[]) => setMessages(current => [...new Map([...current, ...items].map(message => [message.id, message])).values()].sort((a, b) => b.id - a.id)), []);
  const load = useCallback(async (before?: number) => {
    const { data } = await api.get<ChatMessage[]>(`/social/messages/chat/${friendId}`, { params: { before } });
    merge(data);
    // Lần hỏi lại chỉ lấy tin mới nhất nên không nói được còn tin cũ hay không.
    const first = before !== undefined || !started.current;
    started.current = true;
    setState(current => ({ ...current, ready: true, ...(first ? { more: data.length === PAGE } : {}) }));
  }, [friendId, merge]);
  const quietly = useCallback(() => { void load().catch(() => {}); }, [load]);
  useFocusEffect(useCallback(() => {
    void run(() => load());
    const socket = token ? initializeSocket(token) : getSocket();
    const connected = (value: boolean) => setState(current => ({ ...current, connected: value }));
    // Tải lại cũng là cách báo máy chủ rằng tin đã được đọc.
    const receive = (message: ChatMessage) => { if (Number(message.sender_id) === friendId) { merge([message]); quietly(); } };
    const connect = () => { connected(true); quietly(); };
    const disconnect = () => connected(false);
    connected(!!socket?.connected);
    socket?.on('receive_message', receive); socket?.on('connect', connect); socket?.on('disconnect', disconnect);
    const poll = setInterval(() => { if (AppState.currentState === 'active') quietly(); }, 15000);
    return () => { clearInterval(poll); socket?.off('receive_message', receive); socket?.off('connect', connect); socket?.off('disconnect', disconnect); };
  }, [friendId, load, merge, quietly, run, token]));
  const send = async (messageText: string) => {
    const socket = getSocket();
    if (!socket?.connected) { await api.post('/social/messages/send', { receiverId: friendId, messageText }); await load(); return; }
    const result = await new Promise<{ message?: ChatMessage; error?: string }>(resolve => socket.timeout(10000).emit('send_message', { receiverId: friendId, messageText },
      (failure: Error | null, data: { message?: ChatMessage; error?: string }) => resolve(failure ? { error: 'Máy chủ chưa xác nhận tin này. Xem lại cuộc trò chuyện trước khi gửi lại.' } : data)));
    if (!result.message) throw new InputError(result.error || 'Chưa gửi được tin nhắn.');
    merge([result.message]);
    setState(current => ({ ...current, ready: true }));
  };
  return { messages, ...state, error, send, reload: () => void run(() => load()), older: () => void run(() => load(messages.at(-1)?.id)) };
}

const styles = StyleSheet.create({
  notices: { paddingHorizontal: 16, paddingBottom: 4 },
  list: { padding: 16, gap: 10 },
  bubble: { maxWidth: '84%', paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderRadius: 12, gap: 2 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12, borderTopWidth: 1 },
});
