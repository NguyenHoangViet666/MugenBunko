// Bìa bunko sinh tự động cho truyện chưa có ảnh bìa riêng.
// Cùng một truyện luôn ra cùng một bìa: màu theo thể loại chính, hoa văn theo id.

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

// Màu truyền thống Nhật, đã đo tương phản với chữ ngà #f6f1e7 (>= 5.3:1)
// và với chữ màu nhãn trên giấy obi #efe7d8 (>= 5.1:1).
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
const INK = '#f6f1e7';

const DEFAULT_COVER = /(^|\/)assets\/default_novel_cover\.png($|\?)/;

/** Truyện có ảnh bìa do tác giả tải lên (không phải ảnh mặc định). */
export function hasUploadedCover(cover?: string | null): cover is string {
    return Boolean(cover && cover.trim() && !DEFAULT_COVER.test(cover.trim()));
}

/** Màu và chữ kanji đại diện cho một thể loại, dùng chung với bìa sinh tự động. */
export const genreStyle = (genre: string): { bg: string; kanji: string } => GENRES[genre.toLowerCase()] || FALLBACK;

function hash(value: number): number {
    let h = 2166136261 ^ value;
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
}

const svgUrl = (w: number, h: number, body: string) =>
    `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`)}")`;

const line = `fill='none' stroke='${INK}' stroke-opacity='.2' stroke-width='1.1'`;

// 青海波 seigaiha: vảy sóng chồng lên nhau, hàng trước che hàng sau.
function seigaiha(bg: string) {
    const scale = (cx: number, cy: number, r: number) =>
        `<path d='M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}Z' fill='${bg}'/>` +
        [1, 0.7, 0.4].map(k => `<path d='M${cx - r * k} ${cy}A${r * k} ${r * k} 0 0 1 ${cx + r * k} ${cy}' ${line}/>`).join('');
    return { image: svgUrl(40, 20, [[0, 10], [40, 10], [20, 20], [0, 30], [40, 30]].map(([x, y]) => scale(x, y, 20)).join('')), size: '40px 20px' };
}

// 亀甲 kikkō: lưới mai rùa lục giác.
function kikko() {
    return { image: svgUrl(20.78, 36, `<path d='M10.39 0L20.78 6V18L10.39 24L0 18V6ZM10.39 24V36' ${line}/>`), size: '20.78px 36px' };
}

// 七宝 shippō: vòng tròn đan nhau.
function shippo() {
    const circles = [[0, 0], [20, 0], [0, 20], [20, 20], [10, 10]].map(([x, y]) => `<circle cx='${x}' cy='${y}' r='10' ${line}/>`).join('');
    return { image: svgUrl(20, 20, circles), size: '20px 20px' };
}

// 立涌 tatewaku: đường lượn dọc như hơi nước bốc lên.
function tatewaku() {
    return { image: svgUrl(24, 48, `<path d='M7 0C1 12 1 36 7 48M17 0C23 12 23 36 17 48' ${line}/>`), size: '24px 48px' };
}

const PATTERNS = [seigaiha, kikko, shippo, tatewaku];

function primaryGenre(genre?: string | null) {
    const first = (genre || '').split(',').map(part => part.trim()).find(Boolean) || '';
    return { label: first, style: GENRES[first.toLowerCase()] || FALLBACK };
}

function statusText(novel: CoverNovel) {
    if (novel.type === 'oneshot') return { jp: '読切', vi: 'Truyện ngắn' };
    if (novel.status === 'completed') return { jp: '完結', vi: 'Trọn bộ' };
    if (novel.status === 'paused') return { jp: '休載', vi: 'Tạm ngưng' };
    return { jp: '連載中', vi: 'Đang ra' };
}

export interface CoverArt {
    bg: string;
    label: string;
    kanji: string;
    pattern: string;
    patternSize: string;
    lengthClass: 's' | 'm' | 'l' | 'xl';
    author: string;
    obiJp: string;
    obiVi: string;
    chapters: string;
}

const cache = new Map<string, CoverArt>();

export function coverArt(novel: CoverNovel): CoverArt {
    const chapterCount = novel.chapters_count ?? novel.chapters?.length ?? 0;
    const key = [novel.id, novel.title, novel.genre, novel.status, novel.type, chapterCount, novel.author ?? novel.author_name].join('|');
    const cached = cache.get(key);
    if (cached) return cached;
    const { label, style } = primaryGenre(novel.genre);
    const seed = hash(novel.id || novel.title.length);
    const pattern = PATTERNS[seed % PATTERNS.length](style.bg);
    const length = [...novel.title].length;
    const status = statusText(novel);
    const art: CoverArt = {
        bg: style.bg,
        label,
        kanji: style.kanji,
        pattern: pattern.image,
        patternSize: pattern.size,
        lengthClass: length <= 18 ? 's' : length <= 32 ? 'm' : length <= 48 ? 'l' : 'xl',
        author: (novel.author || novel.author_name || '').trim(),
        obiJp: status.jp,
        obiVi: status.vi,
        chapters: novel.type !== 'oneshot' && chapterCount > 0 ? `${chapterCount} chương` : '',
    };
    if (cache.size > 500) cache.clear();
    cache.set(key, art);
    return art;
}

/** Nền mờ phía sau hero: ảnh bìa thật nếu có, nếu không thì màu và hoa văn của bìa sinh. */
export function coverBackdrop(novel: CoverNovel): { backgroundImage?: string; backgroundColor?: string; backgroundSize?: string } {
    if (hasUploadedCover(novel.cover)) return { backgroundImage: `url(${novel.cover})` };
    const art = coverArt(novel);
    return { backgroundColor: art.bg, backgroundImage: art.pattern, backgroundSize: art.patternSize };
}
