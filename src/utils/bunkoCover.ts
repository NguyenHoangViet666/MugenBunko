// Phần CSS của bìa bunko; màu, hoa văn và chữ nằm ở shared/bunko.ts để app dùng chung.
import { COVER_INK, coverDesign, type CoverDesign, type CoverNovel, type CoverPattern } from '../../shared/bunko';

export { genreStyle, hasUploadedCover, type CoverNovel } from '../../shared/bunko';

function patternImage({ width, height, shapes }: CoverPattern, bg: string): string {
    const paths = shapes.map(({ d, filled }) => filled ? `<path d='${d}' fill='${bg}'/>`
        : `<path d='${d}' fill='none' stroke='${COVER_INK}' stroke-opacity='.2' stroke-width='1.1'/>`).join('');
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'>${paths}</svg>`)}")`;
}

export interface CoverArt extends Omit<CoverDesign, 'pattern'> { pattern: string; patternSize: string }

const images = new Map<string, string>();

export function coverArt(novel: CoverNovel): CoverArt {
    const { pattern, ...design } = coverDesign(novel);
    const key = `${design.bg}|${pattern.width}`;
    const image = images.get(key) || patternImage(pattern, design.bg);
    images.set(key, image);
    return { ...design, pattern: image, patternSize: `${pattern.width}px ${pattern.height}px` };
}
