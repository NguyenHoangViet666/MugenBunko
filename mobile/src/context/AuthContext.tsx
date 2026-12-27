import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import api, { setUnauthorizedHandler } from '@/services/api/client';
import { disconnectSocket, initializeSocket } from '@/services/socket/socketClient';
import { clearAuthToken, getAuthToken, setAuthToken } from '@/services/storage/authToken';
import { adoptGuestProgress } from '@/services/storage/readingProgress';
import type { User, UserRole } from '@/types';
import { useToast } from './ToastContext';

const SESSION_KEY = 'mugen_session';
const web = Platform.OS === 'web';

export interface RegisterFields { username: string; displayname: string; email: string; password: string; otp: string }

interface Auth {
  user: User | null;
  /** 'cookie' khi chạy trên web: trình duyệt giữ phiên trong cookie HttpOnly. */
  token: string | null;
  isLoading: boolean;
  hasRole: (...roles: UserRole[]) => boolean;
  /** Các hàm dưới ném lỗi để màn hình gọi tự hiện câu báo. */
  login: (username: string, password: string) => Promise<void>;
  register: (fields: RegisterFields) => Promise<void>;
  sendRegistrationOtp: (email: string) => Promise<string | undefined>;
  requestPasswordReset: (email: string) => Promise<{ message: string; devOtp?: string }>;
  resetPassword: (email: string, otp: string, newPassword: string) => Promise<string>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<string>;
  updateProfile: (fields: { displayname: string; bio: string; avatarSeed: string }) => Promise<void>;
  updateUser: (user: User) => Promise<void>;
  refreshUser: () => Promise<User | null>;
  /** Lưu hoặc bỏ khỏi tủ sách; khách thì được mời đăng nhập. */
  toggleBookmark: (novelId: number) => Promise<void>;
  logout: () => Promise<void>;
}
const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const current = useRef<User | null>(null);

  const updateUser = useCallback(async (next: User) => {
    current.current = next;
    setUser(next);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(next));
  }, []);
  const forgetUser = useCallback(async () => {
    current.current = null;
    setUser(null); setToken(null);
    await clearAuthToken();
    await AsyncStorage.removeItem(SESSION_KEY);
  }, []);
  const enter = useCallback(async (data: { user: User; token: string }) => {
    if (!web) await setAuthToken(data.token);
    await updateUser(data.user);
    setToken(web ? 'cookie' : data.token);
    await adoptGuestProgress(data.user.id).catch(() => {});
  }, [updateUser]);
  const refreshUser = useCallback(async () => {
    const id = current.current?.id;
    if (!id) return null;
    const { data } = await api.get<{ user: User }>(`/auth/refresh/${id}`);
    if (current.current?.id !== id) return null;
    await updateUser(data.user);
    return data.user;
  }, [updateUser]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!current.current) return;
      current.current = null;
      setUser(null); setToken(null);
      showToast('Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.');
    });
    return () => setUnauthorizedHandler(null);
  }, [showToast]);

  useEffect(() => {
    const restore = async () => {
      try {
        const [stored, session] = await Promise.all([getAuthToken(), AsyncStorage.getItem(SESSION_KEY)]);
        if (!session || (!stored && !web)) return;
        let saved: User = JSON.parse(session);
        if (web && stored) {
          // Bản cũ để token trong localStorage: đổi lấy cookie rồi xóa đi.
          saved = (await api.get<{ user: User }>(`/auth/refresh/${saved.id}`)).data.user;
          await clearAuthToken();
        }
        await updateUser(saved);
        setToken(web ? 'cookie' : stored);
      } catch { /* Không khôi phục được phiên thì mở app như khách. */ }
      finally { setIsLoading(false); }
    };
    void restore();
  }, [updateUser]);

  useEffect(() => {
    if (!token) return;
    initializeSocket(token);
    const refresh = () => void refreshUser().catch(() => {});
    refresh();
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
    return () => { subscription.remove(); disconnectSocket(); };
  }, [token, refreshUser]);

  const value = useMemo<Auth>(() => ({
    user, token, isLoading, updateUser, refreshUser,
    hasRole: (...roles) => Boolean(user?.roles.some(role => roles.includes(role))),
    login: async (username, password) => enter((await api.post('/auth/login', { username: username.trim(), password })).data),
    register: async fields => enter((await api.post('/auth/register', {
      ...fields, username: fields.username.trim().toLowerCase(), displayname: fields.displayname.trim(), email: fields.email.trim(), role: 'reader',
    })).data),
    sendRegistrationOtp: async email => (await api.post<{ devOtp?: string }>('/auth/send-otp', { email: email.trim() })).data.devOtp,
    requestPasswordReset: async email => (await api.post('/auth/forgot-password', { email: email.trim() })).data,
    resetPassword: async (email, otp, newPassword) => {
      const { data } = await api.post<{ message: string }>('/auth/reset-password', { email: email.trim(), otp, newPassword });
      await forgetUser();
      return data.message;
    },
    changePassword: async (currentPassword, newPassword) => {
      const { data } = await api.post<{ message: string }>('/auth/change-password', { currentPassword, newPassword });
      // Máy chủ thu hồi mọi phiên cũ, kể cả phiên này.
      await forgetUser();
      return data.message;
    },
    updateProfile: async fields => updateUser((await api.post<{ user: User }>('/auth/update-profile', fields)).data.user),
    toggleBookmark: async novelId => {
      if (!user) { router.push('/login'); return; }
      const { data } = await api.post<{ user: User }>(`/novels/${novelId}/bookmark`, {});
      await updateUser({ ...user, ...data.user });
      showToast(data.user.bookmarks.includes(novelId) ? 'Đã lưu vào tủ sách.' : 'Đã bỏ khỏi tủ sách.');
    },
    logout: async () => {
      try { await api.post('/auth/logout'); }
      catch (error) {
        const response = (error as { response?: { status?: number; data?: { code?: string } } }).response;
        if (response?.status !== 401 && response?.data?.code !== 'ACCOUNT_SUSPENDED') throw error;
      }
      await forgetUser();
    },
  }), [user, token, isLoading, enter, forgetUser, updateUser, refreshUser, router, showToast]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth phải nằm trong AuthProvider');
  return value;
}
