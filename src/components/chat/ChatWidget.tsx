import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import { paths } from '../../app/paths';
import { useSocial } from '../../state/social';
import type { Friend } from '../../state/social';
import type { User } from '../../types';
import { plainText } from '../../utils/plainText';
import { Avatar } from '../Avatar';
import { Icons } from '../Icons';
import { useChat } from './useChat';
import '../../styles/chat.css';

export default function ChatWidget({ currentUser }: { currentUser: User }) {
    const [open, setOpen] = useState(false);
    const { friends, refresh } = useSocial();
    const chat = useChat(currentUser.id, open, friends);
    const button = useRef<HTMLButtonElement>(null);
    useEffect(() => { if (open) void refresh(); }, [open, refresh]);
    const close = () => { setOpen(false); button.current?.focus(); };

    return <div className="chat-widget" onKeyDown={event => { if (event.key === 'Escape' && open) { event.stopPropagation(); close(); } }}>
        {open && <section className="chat-box" aria-label="Tin nhắn">
            {chat.friend ? <Conversation key={chat.friend.id} chat={chat} friend={chat.friend} userId={currentUser.id} onClose={close} />
                : <FriendList friends={friends} online={chat.online} onChoose={chat.setFriend} onClose={close} />}
        </section>}
        <button ref={button} type="button" className="chat-bubble-btn" aria-expanded={open} title="Nhắn tin với bạn bè"
            aria-label={chat.unread ? `Tin nhắn, ${chat.unread} chưa đọc` : 'Tin nhắn'} onClick={() => setOpen(value => !value)}>
            <Icons.MessageSquare size={22} />
            {chat.unread > 0 && <span className="chat-badge">{chat.unread}</span>}
        </button>
    </div>;
}

function FriendList({ friends, online, onChoose, onClose }: { friends: Friend[]; online: Record<number, boolean>; onChoose: (friend: Friend) => void; onClose: () => void }) {
    const [text, setText] = useState('');
    const found = friends
        .filter(friend => plainText(`${friend.displayname} ${friend.username}`).includes(plainText(text.trim())))
        .sort((a, b) => Number(Boolean(online[b.id])) - Number(Boolean(online[a.id])));
    return <>
        <header className="chat-header"><h2>Tin nhắn</h2><CloseButton onClose={onClose} /></header>
        {friends.length > 0 && <input type="search" className="chat-search-input" aria-label="Tìm bạn bè" placeholder="Tìm bạn bè" value={text} onChange={event => setText(event.target.value)} />}
        <div className="chat-body">
            {found.length ? <ul className="chat-friend-list">{found.map(friend => <li key={friend.id}>
                <button type="button" className="chat-friend-item" onClick={() => onChoose(friend)}>
                    <Person friend={friend} online={Boolean(online[friend.id])} />
                </button>
            </li>)}</ul>
                : friends.length ? <p className="chat-empty">Không có bạn nào khớp với tên này.</p>
                : <p className="chat-empty">Kết bạn với người khác để nhắn tin cho nhau. <Link to={`${paths.profile}?tab=friends`} onClick={onClose}>Tìm bạn bè</Link></p>}
        </div>
    </>;
}

function Conversation({ chat, friend, userId, onClose }: { chat: ReturnType<typeof useChat>; friend: Friend; userId: number; onClose: () => void }) {
    const [text, setText] = useState('');
    const body = useRef<HTMLDivElement>(null);
    const { messages, setFriend, countUnread } = chat;
    useEffect(() => { body.current?.scrollTo({ top: body.current.scrollHeight }); }, [messages]);
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const sent = text.trim();
        // Gửi hỏng thì chữ vẫn còn trong ô để thử lại.
        if (sent && await chat.send(sent)) setText(current => current.trim() === sent ? '' : current);
    };
    return <>
        <header className="chat-header">
            <button type="button" className="chat-header-btn" aria-label="Quay lại danh sách bạn bè" onClick={() => { setFriend(null); void countUnread(); }}><Icons.ArrowLeft size={18} /></button>
            <Person friend={friend} online={Boolean(chat.online[friend.id])} />
            <CloseButton onClose={onClose} />
        </header>
        <div className="chat-body" ref={body}>
            <ol className="chat-messages-container">{messages.map(message => <li key={message.id} className={`chat-message ${message.sender_id === userId ? 'is-mine' : ''}`}>
                <p>{message.message_text}</p>
                {message.date && <small>{message.date}</small>}
            </li>)}</ol>
            {!messages.length && !chat.error && <p className="chat-empty">Chưa có tin nhắn. Gửi lời chào đầu tiên đi.</p>}
        </div>
        {chat.error && <p className="chat-error" role="alert">{chat.error}</p>}
        <form className="chat-input-area" aria-busy={chat.sending} onSubmit={event => void submit(event)}>
            <input type="text" className="chat-textarea" aria-label={`Nhắn cho ${friend.displayname}`} placeholder="Nhập tin nhắn…" maxLength={2000} value={text} onChange={event => setText(event.target.value)} />
            <button type="submit" className="chat-send-btn" aria-label={chat.sending ? 'Đang gửi' : 'Gửi tin nhắn'} disabled={chat.sending || !text.trim()}><Icons.Send size={18} /></button>
        </form>
    </>;
}

function Person({ friend, online }: { friend: Friend; online: boolean }) {
    return <span className="chat-person">
        <span className={`chat-avatar ${online ? 'is-online' : ''}`}><Avatar seed={friend.avatarSeed} name={friend.displayname} size={36} /></span>
        <span><strong>{friend.displayname}</strong><small>{online ? 'Đang hoạt động' : `@${friend.username}`}</small></span>
    </span>;
}

function CloseButton({ onClose }: { onClose: () => void }) {
    return <button type="button" className="chat-header-btn" aria-label="Đóng tin nhắn" onClick={onClose}><Icons.X size={18} /></button>;
}
