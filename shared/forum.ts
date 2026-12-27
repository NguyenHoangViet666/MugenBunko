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

const imageTag = /\[img\]\s*(.*?)\s*\[\/img\]/gi;
const safeImage = (url: string) => /^(https?:\/\/|\/uploads\/)/i.test(url);

/** Tách ảnh [img]…[/img] ra khỏi phần chữ của bài viết. */
export function splitImages(content: string): { text: string; images: string[] } {
    const images = [...content.matchAll(imageTag)].map(match => match[1]).filter(safeImage);
    return { text: content.replace(imageTag, '').replace(/\n{3,}/g, '\n\n').trim(), images };
}

export function postImages(post: { content: string; image_url: string | null }): string[] {
    return [...new Set([post.image_url, ...splitImages(post.content).images].filter((url): url is string => Boolean(url)))];
}

/** Một đoạn chữ thuần để xem lướt; phần spoil không lộ ra. */
export function excerpt(content: string, length = 200): string {
    const text = splitImages(content).text
        .replace(/\[spoiler\][\s\S]*?\[\/spoiler\]/gi, '(phần spoil)')
        .replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, '$1')
        .replace(/\*{1,2}([^*\n]+)\*{1,2}/g, '$1')
        .replace(/\s+/g, ' ').trim();
    return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;
}

export type TextPart = { kind: 'text' | 'spoiler' | 'bold' | 'italic' | 'hashtag'; text: string } | { kind: 'link'; text: string; url: string };
const marks = /\[spoiler\]([\s\S]*?)\[\/spoiler\]|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\[([^\]\n]+)\]\(((?:https?:\/\/|www\.)[^\s)]+)\)|(?<![\p{L}\p{N}_/&])(#(?=[\p{N}_]*\p{L})[\p{L}\p{N}_]+)/giu;

/** Đọc các dấu định dạng của diễn đàn: **đậm**, *nghiêng*, [spoiler], [chữ](link) và #hashtag. */
export function parseText(source: string): TextPart[] {
    const parts: TextPart[] = [];
    let end = 0;
    for (const match of source.matchAll(marks)) {
        if (match.index > end) parts.push({ kind: 'text', text: source.slice(end, match.index) });
        end = match.index + match[0].length;
        const [, spoiler, bold, italic, label, url, hashtag] = match;
        if (spoiler !== undefined) parts.push({ kind: 'spoiler', text: spoiler });
        else if (bold !== undefined) parts.push({ kind: 'bold', text: bold });
        else if (italic !== undefined) parts.push({ kind: 'italic', text: italic });
        else if (hashtag !== undefined) parts.push({ kind: 'hashtag', text: hashtag });
        else parts.push({ kind: 'link', text: label, url: /^www\./i.test(url) ? `https://${url}` : url });
    }
    if (end < source.length) parts.push({ kind: 'text', text: source.slice(end) });
    return parts;
}
