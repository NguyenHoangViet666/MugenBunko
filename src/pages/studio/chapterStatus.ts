import type { Chapter } from '../../types';

export const chapterStatus: Record<Chapter['status'], string> = { draft: 'Bản nháp', pending: 'Chờ duyệt', scheduled: 'Đã lên lịch', published: 'Đã đăng' };
export const volumeOf = (chapter: Chapter) => chapter.volume_name || 'Tập 01';
