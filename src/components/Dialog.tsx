import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '../hooks/useDialogFocus';

interface DialogProps {
    title: ReactNode;
    /** Tên đọc bởi trình đọc màn hình khi title có kèm icon. */
    label: string;
    describedBy?: string;
    size?: 'small' | 'medium' | 'large';
    /** Đang gửi dữ liệu: tạm khóa mọi cách đóng hộp. */
    busy?: boolean;
    onClose: () => void;
    children: ReactNode;
}

/** Hộp thoại dùng chung: giữ focus bên trong, đóng bằng Esc, nút × hoặc bấm ra ngoài. */
export function Dialog({ title, label, describedBy, size = 'medium', busy = false, onClose, children }: DialogProps) {
    const ref = useDialogFocus(true);
    const close = () => { if (!busy) onClose(); };
    return createPortal(<div className="modal-overlay" onMouseDown={event => { if (event.target === event.currentTarget) close(); }}>
        <section ref={ref} className={`modal-content dialog dialog-${size}`} role="dialog" aria-modal="true" aria-label={label} aria-describedby={describedBy}
            onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } }}>
            <div className="modal-header dialog-header">
                <h3>{title}</h3>
                <button type="button" className="close-btn" disabled={busy} aria-label={`Đóng ${label.toLocaleLowerCase('vi')}`} onClick={close}>&times;</button>
            </div>
            <div className="modal-body dialog-body">{children}</div>
        </section>
    </div>, document.body);
}
