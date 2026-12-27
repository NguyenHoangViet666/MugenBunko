import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import { API_BASE, api, errorMessage } from '../../api/client';
import type { Friend } from '../../state/social';
import type { Message } from '../../types';

export type ChatMessage = Message & { date?: string };
const byId = (a: ChatMessage, b: ChatMessage) => a.id - b.id;
const merge = (...lists: ChatMessage[][]) => [...new Map(lists.flat().map(message => [message.id, message])).values()].sort(byId);

/** Tin nhắn đi qua socket; HTTP lo lịch sử, đếm chưa đọc và dự phòng khi socket đứt. */
export function useChat(userId: number, open: boolean, friends: Friend[]) {
    const [friend, setFriend] = useState<Friend | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [unread, setUnread] = useState(0);
    const [online, setOnline] = useState<Record<number, boolean>>({});
    const [error, setError] = useState('');
    const [sending, setSending] = useState(false);
    const socket = useRef<Socket | null>(null);
    const history = useRef<AbortController | null>(null);
    const seen = useRef(new Set<number>());
    const counting = useRef(false);
    const live = useRef({ friend, open, friends });
    useEffect(() => { live.current = { friend, open, friends }; });

    const countUnread = useCallback(async () => {
        if (counting.current) return;
        counting.current = true;
        try { setUnread(Number((await api<{ unreadCount: number }>('/social/messages/unread-count')).unreadCount) || 0); }
        catch { /* Lần kết nối lại hoặc quay lại tab sẽ đếm lại. */ }
        finally { counting.current = false; }
    }, []);
    const loadHistory = useCallback(async (friendId: number) => {
        history.current?.abort();
        const controller = new AbortController();
        history.current = controller;
        try {
            const loaded = await api<ChatMessage[]>(`/social/messages/chat/${friendId}`, { signal: controller.signal });
            if (controller.signal.aborted) return;
            setMessages(current => merge(current, loaded));
            void countUnread();
        } catch { if (!controller.signal.aborted) setError('Không thể tải hội thoại. Hãy thử mở lại.'); }
    }, [countUnread]);
    const checkOnline = useCallback(() => {
        const ids = live.current.friends.slice(0, 100).map(item => item.id);
        if (ids.length && socket.current?.connected) socket.current.emit('check_online_status', ids, (statuses: Record<number, boolean>) => setOnline(statuses));
    }, []);

    useEffect(() => {
        const connection = io(API_BASE.replace(/\/api\/?$/, ''), { withCredentials: true, reconnectionDelayMax: 10000 });
        socket.current = connection;
        const reconcile = () => {
            if (document.hidden) return;
            void countUnread();
            if (live.current.open) {
                checkOnline();
                if (live.current.friend) void loadHistory(live.current.friend.id);
            }
        };
        connection.on('connect', reconcile);
        connection.on('receive_message', (message: ChatMessage) => {
            if (seen.current.has(message.id)) return;
            seen.current.add(message.id);
            if (seen.current.size > 500) seen.current.delete(seen.current.values().next().value!);
            const current = live.current.friend;
            const reading = live.current.open && !document.hidden && (current?.id === message.sender_id || current?.id === message.receiver_id);
            if (reading) {
                setMessages(previous => merge(previous, [message]));
                if (message.receiver_id === userId) void api(`/social/messages/chat/${message.sender_id}/read`, { method: 'POST', body: {} }).catch(() => { /* Mở lại hội thoại sẽ đánh dấu đã đọc. */ });
            } else if (message.receiver_id === userId) setUnread(count => count + 1);
        });
        connection.on('messages_read', (data: { userId: number; friendId: number }) => {
            if (data.userId === userId) void countUnread();
        });
        connection.on('friend_status_change', (data: { userId: number; status: 'online' | 'offline' }) =>
            setOnline(current => ({ ...current, [data.userId]: data.status === 'online' })));
        // Socket còn sống thì không hỏi máy chủ định kỳ.
        let timer = 0;
        const fallback = () => {
            if (!connection.connected) reconcile();
            timer = window.setTimeout(fallback, 60000 + Math.random() * 15000);
        };
        void countUnread();
        timer = window.setTimeout(fallback, 60000 + Math.random() * 15000);
        document.addEventListener('visibilitychange', reconcile);
        window.addEventListener('online', reconcile);
        return () => {
            connection.disconnect();
            socket.current = null;
            history.current?.abort();
            window.clearTimeout(timer);
            document.removeEventListener('visibilitychange', reconcile);
            window.removeEventListener('online', reconcile);
        };
    }, [userId, checkOnline, countUnread, loadHistory]);

    const friendId = friend?.id;
    useEffect(() => { if (open) checkOnline(); }, [open, friends, checkOnline]);
    useEffect(() => {
        setMessages([]); setError('');
        if (open && friendId) void loadHistory(friendId); else history.current?.abort();
    }, [open, friendId, loadHistory]);

    const send = async (text: string): Promise<boolean> => {
        if (!friend || sending) return false;
        const receiver = friend.id;
        setSending(true); setError('');
        try {
            const data = await api<{ message: ChatMessage }>('/social/messages/send', { method: 'POST', body: { receiverId: receiver, messageText: text }, fallback: 'Chưa gửi được tin nhắn.' });
            if (live.current.friend?.id === receiver) setMessages(previous => merge(previous, [data.message]));
            return true;
        } catch (problem) { setError(errorMessage(problem)); return false; }
        finally { setSending(false); }
    };
    return { friend, setFriend, messages, unread, online, error, sending, send, countUnread };
}
