import { useState } from 'react';
import type { FormEvent } from 'react';
import { Dialog } from '../../components/Dialog';
import type { Novel } from '../../types';

export interface Collection { id: number; name: string; description: string; isPublic: boolean; shareId: string; coverNovelId: number | null; cover?: string; novelIds: number[] }
export type CollectionFields = Pick<Collection, 'name' | 'description' | 'isPublic' | 'coverNovelId'>;

interface CollectionEditorProps {
    /** Để trống khi tạo kệ mới. */
    collection?: Collection;
    coverChoices: Novel[];
    /** Trả về câu báo lỗi, hoặc chuỗi rỗng khi đã lưu xong. */
    onSave: (fields: CollectionFields) => Promise<string>;
    onClose: () => void;
}

export function CollectionEditor({ collection, coverChoices, onSave, onClose }: CollectionEditorProps) {
    const [fields, setFields] = useState<CollectionFields>({
        name: collection?.name || '', description: collection?.description || '', isPublic: collection?.isPublic || false, coverNovelId: collection?.coverNovelId || null,
    });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const change = (next: Partial<CollectionFields>) => setFields(previous => ({ ...previous, ...next }));
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        const problem = await onSave(fields);
        if (problem) { setError(problem); setBusy(false); } else onClose();
    };
    const title = collection ? 'Chỉnh sửa kệ sách' : 'Kệ sách mới';
    return <Dialog title={title} label={title} onClose={() => { if (!busy) onClose(); }}>
        <form onSubmit={event => void submit(event)}>
            <label className="field">Tên kệ
                <input required maxLength={80} value={fields.name} onChange={event => change({ name: event.target.value })} placeholder="Ví dụ: Để dành cuối tuần" /></label>
            <label className="field">Mô tả
                <textarea rows={3} maxLength={280} value={fields.description} onChange={event => change({ description: event.target.value })} /></label>
            <label className="field">Bìa kệ
                <select value={fields.coverNovelId || ''} onChange={event => change({ coverNovelId: Number(event.target.value) || null })}>
                    <option value="">Tự chọn từ truyện trong kệ</option>{coverChoices.map(novel => <option key={novel.id} value={novel.id}>{novel.title}</option>)}</select></label>
            <label className="dialog-check"><input type="checkbox" checked={fields.isPublic} onChange={event => change({ isPublic: event.target.checked })} /> Cho người có liên kết xem kệ này</label>
            {error && <p role="alert" className="inline-notice">{error}</p>}
            <div className="dialog-actions">
                <button type="button" className="outline-btn" disabled={busy} onClick={onClose}>Hủy bỏ</button>
                <button className="primary-btn" disabled={busy || !fields.name.trim()}>{busy ? 'Đang lưu…' : 'Lưu kệ sách'}</button>
            </div>
        </form>
    </Dialog>;
}
