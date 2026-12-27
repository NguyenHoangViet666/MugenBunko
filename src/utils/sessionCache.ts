/** Bộ nhớ đệm ngắn hạn trong sessionStorage. Mỗi loại dữ liệu có thời hạn riêng. */
export const CACHE = {
    novels: { key: 'mugen_cache_novels', ttl: 30_000 },
    announcements: { key: 'mugen_cache_announcements', ttl: 120_000 },
    events: { key: 'mugen_cache_events', ttl: 120_000 },
    forumPosts: { key: 'mugen_cache_forum_posts', ttl: 45_000 },
    latestComments: { key: 'mugen_cache_latest_comments', ttl: 45_000 },
    latestReviews: { key: 'mugen_cache_latest_reviews', ttl: 45_000 },
} as const;
export type CacheName = keyof typeof CACHE;

const storageKey = (name: CacheName, part?: string) => part ? `${CACHE[name].key}:${part}` : CACHE[name].key;

export function readCache<T>(name: CacheName, part?: string): T | null {
    try {
        const raw = sessionStorage.getItem(storageKey(name, part));
        if (!raw) return null;
        const { data, timestamp } = JSON.parse(raw);
        if (Date.now() - timestamp < CACHE[name].ttl) return data as T;
        sessionStorage.removeItem(storageKey(name, part));
    } catch { /* Trình duyệt chặn lưu trữ hoặc dữ liệu hỏng: coi như chưa có. */ }
    return null;
}

export function writeCache(name: CacheName, data: unknown, part?: string) {
    try { sessionStorage.setItem(storageKey(name, part), JSON.stringify({ data, timestamp: Date.now() })); }
    catch { /* Hết chỗ lưu thì lần sau tải lại từ máy chủ. */ }
}

export function clearCache(...names: CacheName[]) {
    try {
        for (const stored of Object.keys(sessionStorage)) {
            const match = names.length ? names.some(name => stored === CACHE[name].key || stored.startsWith(CACHE[name].key + ':')) : stored.startsWith('mugen_cache_');
            if (match) sessionStorage.removeItem(stored);
        }
    } catch { /* Không có gì để xóa. */ }
}
