import { useEffect, useRef } from 'react';
import DOMPurify from 'dompurify';
import { api } from '../../api/client';
import { Icons } from '../../components/Icons';
import { useRemote } from '../../hooks/useRemote';
import { useFeedback } from '../../state/feedback';
import type { Chapter } from '../../types';
import type { Staff } from '../staff/useStaff';

export interface ChapterItem { id: number; title: string; novelTitle: string }
const statusNames: Record<string, string> = { pending: 'Đang chờ duyệt', published: 'Đã xuất bản', scheduled: 'Đã lên lịch', draft: 'Bản nháp' };

/** Duyệt, trả về nháp hoặc ẩn một chương, có hỏi lại trước việc bất lợi cho tác giả. */
export function useChapterActions(staff: Staff) {
    const { confirm } = useFeedback();
    const send = (id: number, action: 'approve' | 'reject') => api(`/mod/chapters/${id}/action`, { method: 'POST', body: { action }, fallback: 'Không thể xét duyệt chương.' });
    return {
        approve: (item: { id: number }) => staff.run('Đang duyệt chương', 'Đã duyệt chương.', () => send(item.id, 'approve')),
        reject: async (item: { id: number; title: string }) => await confirm(`Trả chương “${item.title}” về bản nháp để tác giả chỉnh sửa?`)
            && staff.run('Đang trả chương về nháp', 'Đã trả chương về nháp để chỉnh sửa.', () => send(item.id, 'reject')),
        hide: async (item: { id: number; title: string }) => await confirm(`Ẩn chương “${item.title}” và trả về bản nháp để tác giả chỉnh sửa?`)
            && staff.run('Đang ẩn chương', 'Đã ẩn chương và chuyển về bản nháp.', () => send(item.id, 'reject')),
    };
}

export function ChapterPreview({ item, staff, onClose }: { item: ChapterItem; staff: Staff; onClose: () => void }) {
    const { data: chapter, error, loading, reload } = useRemote<Chapter>(`/chapters/${item.id}`, { fallback: 'Không thể tải nội dung chương.' });
    const actions = useChapterActions(staff);
    const heading = useRef<HTMLHeadingElement>(null);
    useEffect(() => heading.current?.focus(), []);
    const act = async (action: Promise<boolean>) => { if (await action) onClose(); };

    return <div className="mod-preview">
        <button type="button" className="text-action mod-preview-back" disabled={Boolean(staff.busy)} onClick={onClose}><Icons.ArrowLeft size={16} /> Trở lại danh sách</button>
        <h2 ref={heading} tabIndex={-1}>{item.title}</h2>
        <p className="admin-list-note">{item.novelTitle}{chapter && `, ${(chapter.word_count || 0).toLocaleString('vi-VN')} từ. ${statusNames[chapter.status] || ''}`}</p>
        {loading && <p className="admin-operation" role="status">Đang tải nội dung chương…</p>}
        {error && <div className="admin-notice" role="alert"><p>{error} Hãy đọc được nội dung trước khi quyết định.</p><button type="button" className="text-action" onClick={() => void reload(true)}>Thử lại</button></div>}
        {chapter && <>
            <article className="mod-chapter-body" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(chapter.content || '<p>Chương chưa có nội dung.</p>') }} />
            <div className="mod-review-actions admin-row-actions">
                {chapter.status === 'pending' && <>
                    <button type="button" className="outline-btn small" disabled={staff.locked} onClick={() => void act(actions.reject(chapter))}>Trả về nháp</button>
                    <button type="button" className="primary-btn small" disabled={staff.locked} onClick={() => void act(actions.approve(chapter))}>Duyệt xuất bản</button></>}
                {chapter.status === 'published' && <button type="button" className="outline-btn small mod-danger-button" disabled={staff.locked} onClick={() => void act(actions.hide(chapter))}>Ẩn chương</button>}
            </div>
        </>}
    </div>;
}
