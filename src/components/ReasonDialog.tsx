import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Dialog } from './Dialog';

interface ReasonDialogProps {
    title: string;
    children?: ReactNode;
    fieldLabel: string;
    placeholder?: string;
    submitLabel: string;
    required?: boolean;
    danger?: boolean;
    /** Trả về true khi xong để đóng hộp thoại; false thì giữ lại cho người dùng thử tiếp. */
    onSubmit: (reason: string) => Promise<boolean>;
    onClose: () => void;
}

/** Hộp thoại hỏi lý do: báo cáo bình luận, gỡ truyện, từ chối duyệt... */
export function ReasonDialog({ title, children, fieldLabel, placeholder, submitLabel, required = false, danger = false, onSubmit, onClose }: ReasonDialogProps) {
    const [reason, setReason] = useState('');
    const [busy, setBusy] = useState(false);
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (busy || (required && !reason.trim())) return;
        setBusy(true);
        const done = await onSubmit(reason.trim());
        if (done) onClose(); else setBusy(false);
    };
    return <Dialog title={title} label={title} onClose={() => { if (!busy) onClose(); }}>
        <form onSubmit={event => void submit(event)}>
            {children}
            <label className="field">{fieldLabel}
                <textarea rows={3} maxLength={1000} required={required} value={reason} placeholder={placeholder} onChange={event => setReason(event.target.value)} />
            </label>
            <div className="dialog-actions">
                <button type="button" className="outline-btn" disabled={busy} onClick={onClose}>Hủy bỏ</button>
                <button className={`primary-btn ${danger ? 'danger' : ''}`} disabled={busy || (required && !reason.trim())}>{busy ? 'Đang gửi…' : submitLabel}</button>
            </div>
        </form>
    </Dialog>;
}
