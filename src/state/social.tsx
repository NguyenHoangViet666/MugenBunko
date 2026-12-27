import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { api } from '../api/client';
import { PublicProfileDialog } from '../components/PublicProfileDialog';
import type { User } from '../types';
import { useFeedback } from './feedback';
import { useSession } from './session';

export type Friend = Pick<User, 'id' | 'username' | 'displayname' | 'avatarSeed'> & Partial<User> & { avatar_seed?: string | null };
export type Friendship = 'friend' | 'received' | 'sent' | 'none';
interface SocialLists { friends: Friend[]; received: Friend[]; sent: Friend[] }
const empty: SocialLists = { friends: [], received: [], sent: [] };

interface Social extends SocialLists {
    refresh: () => Promise<void>;
    friendshipWith: (userId: number) => Friendship;
    sendRequest: (userId: number) => Promise<void>;
    acceptRequest: (userId: number) => Promise<void>;
    /** Hủy kết bạn, từ chối hoặc rút lời mời; luôn hỏi lại trước. */
    removeFriend: (userId: number) => Promise<void>;
    openProfile: (username?: string | null) => void;
}
const SocialContext = createContext<Social | null>(null);

export function SocialProvider({ children }: { children: ReactNode }) {
    const { user } = useSession();
    const { showToast, confirm } = useFeedback();
    const [lists, setLists] = useState<SocialLists>(empty);
    const [viewing, setViewing] = useState<string | null>(null);
    const userId = user?.id;

    const refresh = useCallback(async () => {
        if (!userId) { setLists(empty); return; }
        try {
            const data = await api<Partial<SocialLists>>('/social/friends');
            setLists({ friends: data.friends || [], received: data.received || [], sent: data.sent || [] });
        } catch { /* Giữ danh sách cũ khi mất kết nối. */ }
    }, [userId]);
    useEffect(() => { setLists(empty); void refresh(); }, [refresh]);

    const change = useCallback(async (action: 'request' | 'accept' | 'decline', friendId: number, done: string) => {
        try {
            await api(`/social/friends/${action}`, { method: 'POST', body: { friendId } });
            await refresh();
            showToast(done);
        } catch (error) { showToast((error as Error).message); }
    }, [refresh, showToast]);
    const sendRequest = useCallback((id: number) => change('request', id, 'Đã gửi lời mời kết bạn.'), [change]);
    const acceptRequest = useCallback((id: number) => change('accept', id, 'Hai bạn đã trở thành bạn bè.'), [change]);
    const removeFriend = useCallback(async (id: number) => {
        if (await confirm('Bạn có chắc muốn hủy kết bạn hoặc từ chối lời mời này không?')) await change('decline', id, 'Đã hủy liên kết bạn bè.');
    }, [change, confirm]);
    const friendshipWith = useCallback((id: number): Friendship => {
        const has = (list: Friend[]) => list.some(friend => friend.id === id);
        return has(lists.friends) ? 'friend' : has(lists.received) ? 'received' : has(lists.sent) ? 'sent' : 'none';
    }, [lists]);
    const openProfile = useCallback((username?: string | null) => { if (username) setViewing(username); }, []);

    const value = useMemo(() => ({ ...lists, refresh, friendshipWith, sendRequest, acceptRequest, removeFriend, openProfile }),
        [lists, refresh, friendshipWith, sendRequest, acceptRequest, removeFriend, openProfile]);
    return <SocialContext.Provider value={value}>
        {children}
        {viewing && <PublicProfileDialog key={viewing} username={viewing} onClose={() => setViewing(null)} />}
    </SocialContext.Provider>;
}

export function useSocial() {
    const value = useContext(SocialContext);
    if (!value) throw new Error('useSocial phải nằm trong SocialProvider');
    return value;
}
