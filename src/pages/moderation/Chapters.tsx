import { useState } from 'react';
import { authorName } from '../../utils/novelSummary';
import { ListEnd, ListToolbar } from '../staff/ListParts';
import { focusActiveTab } from '../staff/StaffShell';
import { useListView } from '../staff/useListView';
import type { PendingChapter, Staff } from '../staff/useStaff';
import { ChapterPreview, useChapterActions } from './ChapterReview';
import type { ChapterItem } from './ChapterReview';

export function PendingChapters({ staff, preview, onPreview }: { staff: Staff; preview: ChapterItem | null; onPreview: (item: ChapterItem | null) => void }) {
    const view = useListView<PendingChapter>(staff.pending, item => `${item.novelTitle} ${item.title} ${item.authorName || ''}`);
    const { approve, reject } = useChapterActions(staff);
    if (preview) return <ChapterPreview item={preview} staff={staff} onClose={() => { onPreview(null); returnFocus('pending'); }} />;
    return <>
        <ListToolbar view={view} label="chờ duyệt" placeholder="Tìm chương, tác phẩm hoặc tác giả" />
        {view.total > 0 && <table className="admin-table mod-content-table">
            <caption className="sr-only">Chương chờ duyệt</caption>
            <thead><tr><th scope="col">Chương</th><th scope="col">Người gửi</th><th scope="col">Gửi lúc</th><th scope="col">Thao tác</th></tr></thead>
            <tbody>{view.visible.map(item => <tr key={item.id}>
                <td><strong>{item.title}</strong><small>{item.novelTitle}</small></td><td>{item.authorName || 'Ẩn danh'}</td><td><time>{item.date}</time></td>
                <td><div className="admin-row-actions">
                    <button type="button" className="outline-btn small mod-preview-button" aria-label={`Xem chương ${item.title}`} onClick={() => onPreview(item)}>Xem</button>
                    <button type="button" className="outline-btn small" disabled={staff.locked} aria-label={`Trả về nháp ${item.title}`} onClick={() => void reject(item)}>Trả về nháp</button>
                    <button type="button" className="primary-btn small" disabled={staff.locked} aria-label={`Duyệt ${item.title}`} onClick={() => void approve(item)}>Duyệt</button>
                </div></td></tr>)}</tbody>
        </table>}
        <ListEnd view={view} label="chờ duyệt" ready={staff.ready} empty={{ title: 'Không còn chương chờ duyệt', description: 'Chương mới gửi duyệt sẽ xuất hiện tại đây.' }} />
    </>;
}

export function PublishedChapters({ staff }: { staff: Staff }) {
    const [preview, setPreview] = useState<ChapterItem | null>(null);
    const { hide } = useChapterActions(staff);
    const published = staff.novels.flatMap(novel => (novel.chapters || []).filter(chapter => chapter.status === 'published')
        .map(chapter => ({ id: chapter.id, title: chapter.title, novelTitle: novel.title, author: authorName(novel) })));
    const view = useListView(published, item => `${item.novelTitle} ${item.title} ${item.author}`);
    if (preview) return <ChapterPreview item={preview} staff={staff} onClose={() => { setPreview(null); returnFocus('published'); }} />;
    return <>
        <ListToolbar view={view} label="nội dung đã đăng" placeholder="Tìm chương, tác phẩm hoặc tác giả" />
        <p className="admin-list-note">Ẩn chương chỉ trả nội dung về bản nháp để tác giả sửa, không xóa.</p>
        {view.total > 0 && <table className="admin-table mod-content-table">
            <caption className="sr-only">Nội dung đã xuất bản</caption>
            <thead><tr><th scope="col">Chương</th><th scope="col">Tác giả</th><th scope="col">Thao tác</th></tr></thead>
            <tbody>{view.visible.map(item => <tr key={item.id}>
                <td><strong>{item.title}</strong><small>{item.novelTitle}</small></td><td>{item.author}</td>
                <td><div className="admin-row-actions">
                    <button type="button" className="outline-btn small mod-preview-button" aria-label={`Xem chương ${item.title}`} onClick={() => setPreview(item)}>Xem</button>
                    <button type="button" className="outline-btn small mod-danger-button" disabled={staff.locked} aria-label={`Ẩn chương ${item.title}`} onClick={() => void hide(item)}>Ẩn chương</button>
                </div></td></tr>)}</tbody>
        </table>}
        <ListEnd view={view} label="nội dung đã đăng" ready={staff.ready} empty={{ title: 'Chưa có chương đã xuất bản', description: 'Các chương được xuất bản sẽ xuất hiện tại đây.' }} />
    </>;
}

/** Danh sách vừa hiện lại: đưa con trỏ về nút Xem đầu tiên, hết chương thì về tên mục. */
function returnFocus(tab: string) {
    requestAnimationFrame(() => {
        const button = document.querySelector<HTMLElement>(`#mod-panel-${tab} .mod-preview-button`);
        if (button) button.focus(); else focusActiveTab('mod');
    });
}
