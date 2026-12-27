import { useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import DOMPurify from 'dompurify';
import { Icons } from '../../components/Icons';
import { useFeedback } from '../../state/feedback';
import type { Chapter } from '../../types';
import { htmlToText } from '../../utils/studioDraft';
import { chapterStatus } from './chapterStatus';
import { ImageDialog, ScheduleDialog } from './StudioDialogs';
import type { useStudioEditor } from './useStudioEditor';
import { VersionHistory } from './VersionHistory';

const notes: Record<Chapter['status'], string> = {
    published: 'Sửa ở đây chưa đổi bản độc giả đang đọc. Bấm “Cập nhật chương” để đăng bản mới.',
    scheduled: '“Lưu thay đổi” giữ nguyên lịch đăng. Đổi lịch thì chương phải duyệt lại, trừ khi bạn là quản trị viên.',
    pending: 'Chương đang chờ duyệt. Bạn vẫn lưu nội dung mới hoặc rút về bản nháp được.',
    draft: 'Nháp tự lưu mỗi 30 giây. Muốn lưu ngay thì bấm Ctrl+S hoặc ⌘S.',
};

interface ChapterEditorProps {
    chapter: Chapter;
    novelTitle: string;
    volumes: string[];
    editor: ReturnType<typeof useStudioEditor>;
    contentRef: RefObject<HTMLDivElement | null>;
    /** Đang sắp xếp hoặc xóa chương ở mục lục. */
    structureBusy: boolean;
    isAdmin: boolean;
    onBack: () => void;
    onDelete: () => void;
}

export function ChapterEditor({ chapter, novelTitle, volumes, editor, contentRef, structureBusy, isAdmin, onBack, onDelete }: ChapterEditorProps) {
    const { confirm, showToast } = useFeedback();
    const [preview, setPreview] = useState(false);
    const [open, setOpen] = useState<'schedule' | 'image' | 'history' | null>(null);
    const selection = useRef<Range | null>(null);
    const locked = !editor.ready || editor.busy || structureBusy;
    const words = htmlToText(editor.draft.content).split(/\s+/).filter(Boolean).length;

    const rememberSelection = () => {
        const current = window.getSelection();
        selection.current = current?.rangeCount && contentRef.current?.contains(current.getRangeAt(0).commonAncestorContainer) ? current.getRangeAt(0).cloneRange() : null;
    };
    const restoreSelection = () => {
        contentRef.current?.focus();
        if (!selection.current || !contentRef.current?.contains(selection.current.commonAncestorContainer)) return;
        const current = window.getSelection();
        current?.removeAllRanges();
        current?.addRange(selection.current);
    };
    const readContent = () => editor.change({ content: contentRef.current?.innerHTML || '' });
    const format = (command: string) => { contentRef.current?.focus(); document.execCommand(command, false); readContent(); };
    const togglePreview = () => {
        if (preview) requestAnimationFrame(restoreSelection); else rememberSelection();
        setPreview(!preview);
    };
    const insertImage = (url: string) => {
        setOpen(null);
        // Hộp thoại trả focus về nút vừa bấm ở khung hình này; đợi xong mới đặt lại con trỏ.
        requestAnimationFrame(() => {
            restoreSelection();
            const image = document.createElement('img');
            image.src = url; image.alt = 'Minh họa';
            document.execCommand('insertHTML', false, `<div style="text-align: center">${image.outerHTML}</div><p><br></p>`);
            readContent();
        });
    };
    const exportBackup = (type: 'txt' | 'md') => {
        const title = editor.draft.title || 'chuong';
        const url = URL.createObjectURL(new Blob([`${type === 'md' ? '# ' : ''}${title}\n\n${htmlToText(editor.draft.content)}`], { type: 'text/plain;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url; link.download = `${title.replace(/[<>:"/\\|?*]/g, '_')}.${type}`; link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    const showHistory = (shown: boolean) => { editor.onHistoryBusyChange(shown); setOpen(shown ? 'history' : null); };
    const withdraw = async () => {
        if (await confirm(chapter.status === 'published' ? 'Ẩn chương công khai và chuyển về bản nháp?' : 'Rút chương về bản nháp và hủy lịch đăng nếu có?')) void editor.save('withdraw');
    };
    const takeServerCopy = async () => { if (await confirm('Bỏ bản chưa lưu trên máy và dùng nội dung máy chủ?')) editor.resolveConflict(false); };
    const tool = (label: string, content: ReactNode, onClick: () => void) => <button type="button" className="outline-btn small" disabled={locked} aria-label={label} title={label}
        onMouseDown={event => event.preventDefault()} onClick={onClick}>{content}</button>;

    return <>
        <div className="studio-editor-heading">
            <div>
                <button type="button" className="studio-back outline-btn small" onClick={onBack}><Icons.ArrowLeft size={14} /> Mục lục</button>
                <span className={`studio-badge ${chapter.status}`}>{chapterStatus[chapter.status]}</span>
                <span className="studio-editor-novel">{novelTitle}</span>
            </div>
            <button type="button" className="outline-btn small" disabled={editor.loading} onMouseDown={event => event.preventDefault()} onClick={togglePreview}><Icons.Eye size={14} /> {preview ? 'Tiếp tục viết' : 'Xem trước'}</button>
        </div>
        {chapter.scheduled_release && <p className="studio-schedule-info"><Icons.Clock size={15} /> Lịch đăng: {new Date(chapter.scheduled_release).toLocaleString('vi-VN')}{chapter.status === 'pending' ? ', đang chờ duyệt' : ''}</p>}
        {editor.conflict && <div className="inline-notice studio-recovery" role="alert">
            <p>Chương trên máy chủ đã đổi kể từ lần bạn viết trước. Bản đang mở là phần chưa lưu trên máy này. Chọn bản muốn giữ.</p>
            <div className="studio-actions">
                <button type="button" className="outline-btn small" onClick={() => editor.resolveConflict(true)}>Tiếp tục bản trên máy</button>
                <button type="button" className="outline-btn small" onClick={() => void takeServerCopy()}>Dùng bản máy chủ</button>
                <button type="button" className="text-action" onClick={() => exportBackup('txt')}>Xuất bản trên máy ra TXT</button>
            </div>
        </div>}
        {editor.error && <div className="inline-notice studio-error" role="alert">{editor.error} <button type="button" className="text-action" disabled={editor.busy || structureBusy} onClick={editor.reload}>Tải lại để đối chiếu</button></div>}
        <div className="studio-editor-meta">
            <label className="field">Tập<select disabled={locked} value={editor.draft.volumeName} onChange={event => editor.change({ volumeName: event.target.value })}>
                {[...new Set([...volumes, editor.draft.volumeName].filter(Boolean))].map(volume => <option key={volume} value={volume}>{volume}</option>)}</select></label>
            <label className="field">Tiêu đề chương<input type="text" maxLength={255} disabled={!editor.ready || structureBusy} value={editor.draft.title} onChange={event => editor.change({ title: event.target.value })} /></label>
        </div>
        <div className="studio-toolbar">
            <div className="studio-actions" role="toolbar" aria-label="Định dạng" hidden={preview}>
                {tool('In đậm (Ctrl+B)', <strong>B</strong>, () => format('bold'))}
                {tool('In nghiêng (Ctrl+I)', <em>I</em>, () => format('italic'))}
                {tool('Căn trái', 'Căn trái', () => format('justifyLeft'))}
                {tool('Căn giữa', 'Căn giữa', () => format('justifyCenter'))}
                {tool('Chèn ảnh', 'Chèn ảnh', () => { rememberSelection(); setOpen('image'); })}
            </div>
            <div className="studio-actions">
                <button type="button" className="outline-btn small" disabled={locked || editor.conflict} onClick={() => showHistory(true)}>Lịch sử phiên bản</button>
                <button type="button" className="outline-btn small" disabled={!editor.ready} title="Tải chương về máy dạng TXT" onClick={() => exportBackup('txt')}>TXT</button>
                <button type="button" className="outline-btn small" disabled={!editor.ready} title="Tải chương về máy dạng Markdown" onClick={() => exportBackup('md')}>MD</button>
            </div>
        </div>
        <div className="studio-save-status" role="status" aria-live="polite">
            <span>{words.toLocaleString('vi-VN')} từ, đọc khoảng {Math.max(1, Math.ceil(words / 220))} phút</span>
            <span className={editor.dirty ? 'studio-unsaved' : ''}>{editor.loading ? 'Đang tải chương…' : editor.status}</span>
        </div>
        <div hidden={preview}><div ref={contentRef} className="editor-body-textarea studio-content font-serif"
            contentEditable={editor.ready && !structureBusy && open !== 'history'} suppressContentEditableWarning role="textbox" aria-label="Nội dung chương" aria-multiline="true" aria-busy={editor.loading}
            onInput={readContent}
            onPaste={event => {
                event.preventDefault();
                const html = event.clipboardData.getData('text/html');
                if (html) document.execCommand('insertHTML', false, DOMPurify.sanitize(html));
                else document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
                readContent();
            }} /></div>
        {preview && <article className="studio-reader-preview reader-content-body font-serif" aria-label="Xem trước chương">
            <h1>{editor.draft.title}</h1>
            <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(editor.draft.content) }} />
        </article>}
        <p className="studio-publishing-note">{notes[chapter.status]}</p>
        <div className="studio-editor-footer">
            <button type="button" className="text-action studio-danger" disabled={locked} onClick={onDelete}>Xóa chương</button>
            <div className="studio-actions">
                <button type="button" className="outline-btn" disabled={locked || editor.conflict} onClick={() => void editor.save()}>{chapter.status === 'published' ? 'Giữ bản sửa trên máy' : chapter.status === 'draft' ? 'Lưu nháp' : 'Lưu thay đổi'}</button>
                {chapter.status !== 'draft' && <button type="button" className="outline-btn" disabled={locked || editor.conflict} onClick={() => void withdraw()}>{chapter.status === 'published' ? 'Ẩn về nháp' : 'Rút về nháp'}</button>}
                {chapter.status !== 'published' && <button type="button" className="outline-btn" disabled={locked || editor.conflict} onClick={() => setOpen('schedule')}>{chapter.scheduled_release ? 'Đổi lịch đăng' : 'Hẹn giờ đăng'}</button>}
                {(chapter.status === 'draft' || chapter.status === 'published') && <button type="button" className="primary-btn" disabled={locked || editor.conflict} onClick={() => void editor.save('publish')}>
                    {editor.busy ? 'Đang lưu…' : chapter.status === 'published' ? 'Cập nhật chương' : isAdmin ? 'Xuất bản chương' : 'Gửi duyệt chương'}</button>}
            </div>
        </div>
        {open === 'schedule' && <ScheduleDialog current={chapter.scheduled_release} busy={editor.busy} error={editor.error} needsApproval={!isAdmin} onClose={() => setOpen(null)}
            onSubmit={time => void editor.save('schedule', time).then(saved => { if (saved) setOpen(null); })} />}
        {open === 'image' && <ImageDialog onClose={() => setOpen(null)} onInsert={insertImage} />}
        {open === 'history' && <VersionHistory chapterId={chapter.id} draft={editor.draft} onClose={() => showHistory(false)}
            onRestored={restored => { editor.restored(restored); showHistory(false); showToast('Đã khôi phục thành bản nháp.'); }} />}
    </>;
}
