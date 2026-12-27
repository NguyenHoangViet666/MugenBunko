// Bìa bunko sinh tự động cho truyện chưa có ảnh bìa riêng, dùng chung cho web và app.
// Cùng một truyện luôn ra cùng một bìa: màu theo thể loại chính, hoa văn theo mã truyện.

export interface CoverNovel {
    id: number;
    title: string;
    cover?: string | null;
    genre?: string | null;
    author?: string | null;
    author_name?: string | null;
    status?: string | null;
    type?: string | null;
    chapters_count?: number | null;
    chapters?: unknown[] | null;
}

interface GenreStyle { bg: string; kanji: string }

export const COVER_INK = '#f6f1e7';

// Màu truyền thống Nhật, đã đo tương phản với chữ ngà COVER_INK (>= 5.3:1)
// và với chữ màu nhãn trên giấy obi #efe7d8 (>= 5.1:1).
// App nhúng một bộ chữ cắt gọn: thêm chữ kanji mới thì tạo lại mobile/assets/fonts/MugenKanji-Bold.ttf.
const GENRES: Record<string, GenreStyle> = {
    'fantasy': { bg: '#2f4a6d', kanji: '幻' },        // 藍 ai
    'isekai': { bg: '#365f52', kanji: '異' },         // 青竹 aotake
    'romance': { bg: '#8c4a5a', kanji: '恋' },        // 臙脂 enji
    'sci-fi': { bg: '#3b3355', kanji: '宙' },         // 紫紺 shikon
    'slice of life': { bg: '#7d5a1e', kanji: '日' },  // 黄土 oudo
    'trinh thám': { bg: '#34312e', kanji: '謎' },
    'hài hước': { bg: '#7d5a1e', kanji: '笑' },
    'học đường': { bg: '#365f52', kanji: '学' },
    'hành động': { bg: '#8c4a5a', kanji: '闘' },
    'kinh dị': { bg: '#34312e', kanji: '怪' },
};
const FALLBACK: GenreStyle = { bg: '#34312e', kanji: '文' }; // 墨 sumi

const DEFAULT_COVER = /(^|\/)assets\/default_novel_cover\.png($|\?)/;

/** Truyện có ảnh bìa do tác giả tải lên (không phải ảnh mặc định). */
export function hasUploadedCover(cover?: string | null): cover is string {
    return Boolean(cover && cover.trim() && !DEFAULT_COVER.test(cover.trim()));
}

/** Màu và chữ kanji đại diện cho một thể loại, dùng chung với bìa sinh tự động. */
export const genreStyle = (genre: string): GenreStyle => GENRES[genre.toLowerCase()] || FALLBACK;

function hash(value: number): number {
    let h = 2166136261 ^ value;
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
}

/** Một ô hoa văn lặp lại. Nét có `filled` được tô bằng màu nền để che nét phía sau. */
export interface CoverPattern { width: number; height: number; shapes: Array<{ d: string; filled?: boolean }> }

const arch = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}`;
const circle = (cx: number, cy: number, r: number) => `${arch(cx, cy, r)}A${r} ${r} 0 0 1 ${cx - r} ${cy}Z`;
const PATTERNS: CoverPattern[] = [
    // 青海波 seigaiha: vảy sóng chồng lên nhau, hàng trước che hàng sau.
    { width: 40, height: 20, shapes: [[0, 10], [40, 10], [20, 20], [0, 30], [40, 30]].flatMap(([x, y]) => [
        { d: `${arch(x, y, 20)}Z`, filled: true }, ...[20, 14, 8].map(r => ({ d: arch(x, y, r) }))]) },
    // 亀甲 kikkō: lưới mai rùa lục giác.
    { width: 20.78, height: 36, shapes: [{ d: 'M10.39 0L20.78 6V18L10.39 24L0 18V6ZM10.39 24V36' }] },
    // 七宝 shippō: vòng tròn đan nhau.
    { width: 20, height: 20, shapes: [[0, 0], [20, 0], [0, 20], [20, 20], [10, 10]].map(([x, y]) => ({ d: circle(x, y, 10) })) },
    // 立涌 tatewaku: đường lượn dọc như hơi nước bốc lên.
    { width: 24, height: 48, shapes: [{ d: 'M7 0C1 12 1 36 7 48M17 0C23 12 23 36 17 48' }] },
];

function statusText(novel: CoverNovel) {
    if (novel.type === 'oneshot') return { jp: '読切', vi: 'Truyện ngắn' };
    if (novel.status === 'completed') return { jp: '完結', vi: 'Trọn bộ' };
    if (novel.status === 'paused') return { jp: '休載', vi: 'Tạm ngưng' };
    return { jp: '連載中', vi: 'Đang ra' };
}

export interface CoverDesign {
    bg: string;
    label: string;
    kanji: string;
    pattern: CoverPattern;
    lengthClass: 's' | 'm' | 'l' | 'xl';
    author: string;
    obiJp: string;
    obiVi: string;
    chapters: string;
}

export function coverDesign(novel: CoverNovel): CoverDesign {
    const label = (novel.genre || '').split(',').map(part => part.trim()).find(Boolean) || '';
    const { bg, kanji } = genreStyle(label);
    const length = [...novel.title].length;
    const status = statusText(novel);
    const chapterCount = novel.chapters_count ?? novel.chapters?.length ?? 0;
    return {
        bg, label, kanji,
        pattern: PATTERNS[hash(novel.id || novel.title.length) % PATTERNS.length],
        lengthClass: length <= 18 ? 's' : length <= 32 ? 'm' : length <= 48 ? 'l' : 'xl',
        author: (novel.author || novel.author_name || '').trim(),
        obiJp: status.jp,
        obiVi: status.vi,
        chapters: novel.type !== 'oneshot' && chapterCount > 0 ? `${chapterCount} chương` : '',
    };
}
