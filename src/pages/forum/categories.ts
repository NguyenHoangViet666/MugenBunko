export const channels = [
    { id: 'general', name: 'Thảo luận' },
    { id: 'review', name: 'Review' },
    { id: 'spoil', name: 'Spoil' },
    { id: 'qa', name: 'Hỏi đáp' },
    { id: 'misc', name: 'Góc Wibu' },
    { id: 'announcement', name: 'Thông báo' },
] as const;

// Bài đăng từ bản cũ lưu tên chuyên mục bằng chữ.
const aliases: Record<string, string> = {
    'thảo luận chung': 'general', 'thảo luận': 'general', 'thông báo': 'announcement', 'thông báo hệ thống': 'announcement',
    'review truyện': 'review', 'review tác phẩm': 'review', 'đánh giá': 'review', 'spoil tình tiết': 'spoil', 'spoil nội dung': 'spoil',
    'q&a': 'qa', 'hỏi đáp': 'qa', 'hỏi đáp thắc mắc': 'qa', 'linh tinh': 'misc', 'linh tinh khác': 'misc',
};

export function categoryId(category?: string | null): string {
    const value = (category || 'general').trim().toLowerCase();
    return aliases[value] || value;
}

export function categoryName(category?: string | null): string {
    const id = categoryId(category);
    return channels.find(channel => channel.id === id)?.name || category || 'Thảo luận';
}
