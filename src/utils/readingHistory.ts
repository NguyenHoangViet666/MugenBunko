export interface HistoryItem { novelId: number; novelTitle: string; chapterIndex: number; chapterTitle: string; updatedAt?: number }

const historyKey = (username?: string) => `mugen_reading_history_${username || 'guest'}`;

export function getReadingHistory(username?: string): HistoryItem[] {
    try {
        const saved = JSON.parse(localStorage.getItem(historyKey(username)) || '[]');
        return Array.isArray(saved) ? saved.filter(item => item && Number.isInteger(item.novelId)) : [];
    } catch { return []; }
}

/** Bỏ một truyện khỏi mục đọc tiếp; tiến độ của truyện vẫn còn. */
export function forgetReading(username: string | undefined, novelId: number): HistoryItem[] {
    const rest = getReadingHistory(username).filter(item => item.novelId !== novelId);
    try { localStorage.setItem(historyKey(username), JSON.stringify(rest)); } catch { /* Trình duyệt chặn lưu trữ. */ }
    return rest;
}
