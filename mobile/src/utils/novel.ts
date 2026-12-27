import type { Chapter, Novel } from '@/types';

export const authorName = (novel: Novel) => novel.author || novel.author_name || 'Ẩn danh';
export const chapterCount = (novel: Novel) => novel.detailsLoaded === false ? Number(novel.chapters_count) || 0
  : (novel.chapters || []).filter(chapter => chapter.status === 'published').length;
export const novelStatus = (novel: Novel) => ({ completed: 'Trọn bộ', paused: 'Tạm ngưng', suspended: 'Đã khóa', draft: 'Bản nháp' } as Record<string, string>)[novel.status] || 'Đang ra';
export const novelLength = (novel: Novel) => novel.type === 'oneshot' ? 'Truyện ngắn' : `${chapterCount(novel)} chương, ${novelStatus(novel).toLocaleLowerCase('vi')}`;
/** null khi chưa ai đánh giá: không bịa ra điểm mặc định. */
export const averageStars = (novel: Novel) => novel.reviewsCount && Number(novel.rating) ? Number(novel.rating).toFixed(1) : null;

/** 12345 thành "12,3 N". Hermes trên iOS chưa có kiểu số rút gọn. */
export function shortNumber(value: number | string | undefined): string {
  const number = Number(value) || 0;
  for (const [size, unit] of [[1e9, 'T'], [1e6, 'Tr'], [1e3, 'N']] as const) {
    if (number >= size) return `${(number / size).toFixed(number / size < 100 ? 1 : 0).replace(/\.0$/, '').replace('.', ',')} ${unit}`;
  }
  return String(number);
}
export const readCount = (novel: Novel) => `${shortNumber(novel.reads)} lượt đọc`;

export const chapterStatus: Record<Chapter['status'], string> = { draft: 'Bản nháp', pending: 'Chờ duyệt', scheduled: 'Đã lên lịch', published: 'Đã đăng' };
