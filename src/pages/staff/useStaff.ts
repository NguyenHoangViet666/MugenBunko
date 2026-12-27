import { useCallback, useRef, useState } from 'react';
import { errorMessage } from '../../api/client';
import { useNovelList } from '../../hooks/useNovel';
import { useRemote } from '../../hooks/useRemote';
import { useFeedback } from '../../state/feedback';
import type { User } from '../../types';

export interface PendingChapter { id: number; novelId: number; novelTitle: string; title: string; authorName?: string; date: string }
export interface ReportedComment {
    reportId: number; reason: string; date: string; reporter: string; commentId: number; commentText: string; commentAuthor: string; commentAuthorUsername: string;
}
interface Queue { pendingChapters: PendingChapter[]; reportedComments: ReportedComment[]; usersList: User[] }

/** Dữ liệu và thao tác dùng chung cho trang kiểm duyệt và trang quản trị. */
export function useStaff() {
    const { showToast } = useFeedback();
    const queue = useRemote<Queue>('/mod/dashboard', { fallback: 'Không thể tải tài khoản và hàng đợi kiểm duyệt.' });
    const library = useNovelList({});
    const [busy, setBusy] = useState('');
    const running = useRef(false);
    const loading = queue.loading || library.loading;
    const error = queue.error || library.error;
    const reloadQueue = queue.reload;
    const reloadLibrary = library.reload;
    const reload = useCallback(async () => { await Promise.all([reloadQueue(true), reloadLibrary(true)]); }, [reloadQueue, reloadLibrary]);

    /** Chạy một thao tác, báo kết quả rồi tải lại danh sách. Trả về true nếu thành công. */
    const run = useCallback(async (label: string, done: string, action: () => Promise<unknown>) => {
        if (running.current) return false;
        running.current = true;
        setBusy(label);
        try {
            await action();
            showToast(done);
            await reload();
            return true;
        } catch (reason) {
            showToast(errorMessage(reason));
            return false;
        } finally {
            running.current = false;
            setBusy('');
        }
    }, [reload, showToast]);

    return {
        pending: queue.data?.pendingChapters || [], reports: queue.data?.reportedComments || [], users: queue.data?.usersList || [], novels: library.novels,
        loading, error, busy, reload, run,
        /** Danh sách trống lúc đang tải hoặc lỗi thì chưa được kết luận là "không có gì". */
        ready: !loading && !error,
        locked: Boolean(busy) || loading || Boolean(error),
    };
}
export type Staff = ReturnType<typeof useStaff>;
