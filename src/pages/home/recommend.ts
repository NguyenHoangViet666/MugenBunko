import type { Novel } from '../../types';

/** Gợi ý theo thể loại và thẻ của những truyện đã đọc hoặc đã lưu; chưa đọc gì thì không gợi ý. */
export function recommendNovels(candidates: Novel[], known: Novel[], limit: number): Novel[] {
    const interests = new Map<string, number>();
    const add = (name: string, weight: number) => interests.set(name, (interests.get(name) || 0) + weight);
    for (const novel of known) {
        novel.genre?.split(',').forEach(genre => add(genre.trim(), 3));
        novel.tags?.forEach(tag => add(tag, 1));
    }
    if (!interests.size) return [];
    const seen = new Set(known.map(novel => novel.id));
    const score = (novel: Novel) => [...novel.genre.split(',').map(genre => genre.trim()), ...(novel.tags || [])].reduce((sum, name) => sum + (interests.get(name) || 0), 0) + (Number(novel.rating) || 0) / 2;
    return candidates.filter(novel => !seen.has(novel.id)).map(novel => ({ novel, score: score(novel) }))
        .sort((a, b) => b.score - a.score || Number(b.novel.reads) - Number(a.novel.reads)).slice(0, limit).map(item => item.novel);
}
