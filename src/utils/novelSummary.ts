import type { Novel, Review } from '../types';

export function publishedChapterCount(novel: Novel): number {
    return novel.detailsLoaded === false ? Number(novel.chapters_count) || 0 : (novel.chapters || []).filter(chapter => chapter.status === 'published').length;
}

export const publishedChapters = (novel: Novel) => (novel.chapters || []).filter(chapter => chapter.status === 'published');

/** Điểm trung bình một chữ số thập phân, hoặc 'N/A' khi chưa ai đánh giá. */
export function averageStars(novel: Novel, reviews?: Review[]): string {
    if (reviews) return reviews.length ? (reviews.reduce((sum, review) => sum + review.stars, 0) / reviews.length).toFixed(1) : 'N/A';
    return novel.reviewsCount && Number(novel.rating) ? Number(novel.rating).toFixed(1) : 'N/A';
}

export const authorName = (novel: Novel) => novel.author || novel.author_name || 'Ẩn danh';

export const novelStatus = (novel: Novel) => ({ completed: 'Trọn bộ', paused: 'Tạm ngưng', suspended: 'Đã khóa', draft: 'Bản nháp' } as Record<string, string>)[novel.status] || 'Đang ra';

const compact = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });
export const readCount = (novel: Novel) => `${compact.format(Number(novel.reads) || 0)} lượt đọc`;
