import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { api, setSessionHandlers } from '../api/client';
import { authPath, paths } from '../app/paths';
import type { User, UserRole } from '../types';
import { clearCache } from '../utils/sessionCache';
import { useFeedback } from './feedback';

const SESSION_KEY = 'mugen_session';

export interface LoginFields { username: string; password: string }
export interface RegisterFields extends LoginFields { displayname: string; email: string; otp: string }
export interface ResetPasswordFields { email: string; otp: string; newPassword: string }

interface Session {
    user: User | null;
    hasRole: (...roles: UserRole[]) => boolean;
    /** Ghi lại thông tin tài khoản mới nhất mà máy chủ vừa trả về. */
    updateUser: (user: User) => void;
    refreshUser: () => Promise<void>;
    login: (fields: LoginFields) => Promise<void>;
    register: (fields: RegisterFields) => Promise<void>;
    logout: () => Promise<void>;
    sendRegistrationOtp: (email: string) => Promise<string | undefined>;
    requestPasswordReset: (email: string) => Promise<{ message: string; devOtp?: string }>;
    resetPassword: (fields: ResetPasswordFields) => Promise<void>;
    changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
    /** Lời nhắn hiện ở trang đăng nhập, ví dụ sau khi đổi mật khẩu. */
    authNotice: string;
}
const SessionContext = createContext<Session | null>(null);

function storedUser(): User | null {
    try {
        const user = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
        return user?.id ? { ...user, roles: user.roles || ['reader'], bookmarks: user.bookmarks || [], notifications: user.notifications || [] } : null;
    } catch { return null; }
}

export function SessionProvider({ children }: { children: ReactNode }) {
    const navigate = useNavigate();
    const { showToast } = useFeedback();
    const [user, setUser] = useState<User | null>(storedUser);
    const [authNotice, setAuthNotice] = useState('');
    const current = useRef(user);

    const updateUser = useCallback((next: User) => {
        current.current = next;
        localStorage.setItem(SESSION_KEY, JSON.stringify(next));
        setUser(next);
    }, []);
    const forgetUser = useCallback(() => {
        current.current = null;
        localStorage.removeItem(SESSION_KEY);
        clearCache();
        setUser(null);
    }, []);

    useEffect(() => {
        setSessionHandlers({
            onExpired: message => {
                if (!current.current) return;
                forgetUser();
                showToast(message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
            },
            onForbidden: showToast,
        });
        // Đăng nhập hoặc đăng xuất ở tab khác thì tab này đổi theo.
        const onStorage = (event: StorageEvent) => {
            if (event.key !== SESSION_KEY && event.key !== null) return;
            const next = storedUser();
            if (next?.id !== current.current?.id) clearCache();
            current.current = next;
            setUser(next);
        };
        window.addEventListener('storage', onStorage);
        return () => { setSessionHandlers(null); window.removeEventListener('storage', onStorage); };
    }, [forgetUser, showToast]);

    const refreshUser = useCallback(async () => {
        const id = current.current?.id;
        if (!id) return;
        clearCache('forumPosts', 'latestComments', 'latestReviews');
        try {
            const data = await api<{ user?: User }>(`/auth/refresh/${id}`);
            if (data.user && current.current?.id === id) updateUser(data.user);
        } catch { /* Vẫn dùng thông tin đã lưu; lần gọi sau sẽ thử lại. */ }
    }, [updateUser]);
    useEffect(() => { void refreshUser(); }, [refreshUser]);

    const enter = useCallback((next: User) => { setAuthNotice(''); clearCache(); updateUser(next); }, [updateUser]);
    const login = useCallback(async ({ username, password }: LoginFields) => {
        const data = await api<{ user: User }>('/auth/login', { method: 'POST', body: { username: username.trim(), password }, fallback: 'Đăng nhập không thành công.' });
        enter(data.user);
        showToast(`Chào mừng trở lại, ${data.user.displayname}.`);
    }, [enter, showToast]);
    const register = useCallback(async (fields: RegisterFields) => {
        const data = await api<{ user: User }>('/auth/register', {
            method: 'POST', fallback: 'Đăng ký không thành công.',
            body: { ...fields, username: fields.username.trim().toLowerCase(), displayname: fields.displayname.trim(), email: fields.email.trim(), role: 'reader' },
        });
        enter(data.user);
        showToast('Chào mừng bạn đến với MugenBunko.');
    }, [enter, showToast]);
    const logout = useCallback(async () => {
        try { await api('/auth/logout', { method: 'POST' }); }
        catch (error) {
            if ((error as { status?: number }).status !== 401) {
                showToast('Không thể kết thúc phiên trên máy chủ. Kiểm tra kết nối rồi thử lại.');
                return;
            }
        }
        // Về trang chủ trước, để trang riêng tư không kịp chuyển hướng sang đăng nhập.
        navigate(paths.home);
        forgetUser();
        showToast('Đã đăng xuất tài khoản an toàn.');
    }, [forgetUser, navigate, showToast]);

    const sendRegistrationOtp = useCallback(async (email: string) =>
        (await api<{ devOtp?: string }>('/auth/send-otp', { method: 'POST', body: { email }, fallback: 'Không thể gửi mã xác thực.' })).devOtp, []);
    const requestPasswordReset = useCallback((email: string) =>
        api<{ message: string; devOtp?: string }>('/auth/forgot-password', { method: 'POST', body: { email } }), []);
    const resetPassword = useCallback(async (fields: ResetPasswordFields) => {
        await api('/auth/reset-password', { method: 'POST', body: fields });
        forgetUser();
    }, [forgetUser]);
    const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
        const data = await api<{ message: string }>('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } });
        setAuthNotice(data.message);
        navigate(authPath('login', paths.profileSettings), { replace: true });
        forgetUser();
    }, [forgetUser, navigate]);

    const value = useMemo<Session>(() => ({
        user, updateUser, refreshUser, login, register, logout, sendRegistrationOtp, requestPasswordReset, resetPassword, changePassword, authNotice,
        hasRole: (...roles) => Boolean(user?.roles.some(role => roles.includes(role))),
    }), [user, updateUser, refreshUser, login, register, logout, sendRegistrationOtp, requestPasswordReset, resetPassword, changePassword, authNotice]);
    return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
    const value = useContext(SessionContext);
    if (!value) throw new Error('useSession phải nằm trong SessionProvider');
    return value;
}
