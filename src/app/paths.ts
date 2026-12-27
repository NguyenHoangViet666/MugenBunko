/** Nơi duy nhất biết hình dạng các đường dẫn của web. */
export type AuthMode = 'login' | 'register' | 'forgot-password';

export const paths = {
    home: '/',
    library: '/library',
    studio: '/studio',
    forum: '/forum',
    forumPost: (id: number) => `/forum?post=${id}`,
    forumSearch: (text: string) => `/forum?q=${encodeURIComponent(text)}`,
    elections: '/elections',
    election: (id: number) => `/elections/${id}`,
    about: '/about',
    rules: '/rules',
    ruleSection: (id: number) => `/rules?section=${id}`,
    manageRules: '/manage-rules',
    moderation: '/mod-dashboard',
    admin: '/admin-dashboard',
    profile: '/profile',
    profileSettings: '/profile?tab=settings',
    user: (username: string) => `/profile/${encodeURIComponent(username)}`,
    novel: (id: number) => `/novel/${id}`,
    reader: (id: number, chapterIndex: number) => `/novel/${id}/reader/${chapterIndex}`,
    event: (id: number) => `/event/${id}`,
    collection: (shareId: string) => `/collection/${shareId}`,
    explore: (filters: { genre?: string; type?: string; status?: string; sort?: string; q?: string } = {}) => {
        const params = new URLSearchParams();
        if (filters.q?.trim()) params.set('q', filters.q.trim());
        if (filters.genre && filters.genre !== 'Tất cả') params.set('genre', filters.genre);
        if (filters.type && filters.type !== 'all') params.set('type', filters.type);
        if (filters.status && filters.status !== 'all') params.set('status', filters.status);
        if (filters.sort && filters.sort !== 'reads') params.set('sort', filters.sort);
        return params.size ? `/explore?${params}` : '/explore';
    },
};

const returnable = [
    /^\/(?:|library|about|mod-dashboard|admin-dashboard|manage-rules)$/,
    /^\/profile(?:\?tab=(?:works|posts|friends|settings))?$/,
    /^\/studio(?:\?[^#\\]*)?$/,
    /^\/explore(?:\?[^#\\]*)?$/,
    /^\/forum(?:\?[^#\\]*)?$/,
    /^\/rules(?:\?section=[1-9]\d*)?$/,
    /^\/elections(?:\/[1-9]\d*)?$/,
    /^\/novel\/[1-9]\d*(?:\/reader\/\d+)?$/,
    /^\/event\/[1-9]\d*$/,
    /^\/collection\/[a-f0-9]{32}$/,
];

/** Chỉ cho quay lại trang của chính web này sau khi đăng nhập; mọi thứ lạ đều về trang chủ. */
export function safeReturnPath(value: string | null | undefined): string {
    if (!value || value.length > 2000) return paths.home;
    if (returnable.some(pattern => pattern.test(value))) return value;
    if (/^\/profile\/[^/?#\\]+$/.test(value)) {
        try { decodeURIComponent(value); return value; } catch { return paths.home; }
    }
    return paths.home;
}

export function authPath(mode: AuthMode, returnTo?: string | null): string {
    const target = safeReturnPath(returnTo);
    return target === paths.home ? `/${mode}` : `/${mode}?returnTo=${encodeURIComponent(target)}`;
}

/** Link kiểu cũ (/#/novel/1) đã chia sẻ trước đây vẫn phải mở đúng trang. */
export function pathFromLegacyHash(hash: string): string | null {
    if (!hash.startsWith('#/')) return null;
    const path = hash.slice(1);
    const auth = path.match(/^\/(login|register|forgot-password)(?:\?(.*))?$/);
    if (auth) {
        const returnTo = new URLSearchParams(auth[2]).get('returnTo');
        return authPath(auth[1] as AuthMode, returnTo?.startsWith('#') ? returnTo.slice(1) : returnTo);
    }
    return safeReturnPath(path);
}
