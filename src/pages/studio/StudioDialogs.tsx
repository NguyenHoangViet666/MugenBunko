import { useState } from 'react';
import type { FormEvent } from 'react';
import { errorMessage } from '../../api/client';
import { uploadImage } from '../../api/upload';
import { Dialog } from '../../components/Dialog';
import { toLocalDatetime } from '../../utils/studioDraft';

export type VolumeAction = { kind: 'add' } | { kind: 'rename'; volume: string } | { kind: 'move'; count: number };

/** Thêm tập, đổi tên tập, hoặc chọn tập đích cho các chương đang chọn. */
export function VolumeDialog({ action, volumes, busy, error, onClose, onSubmit }: {
    action: VolumeAction; volumes: string[]; busy: boolean; error: string; onClose: () => void; onSubmit: (name: string) => void;
}) {
    const [name, setName] = useState(action.kind === 'rename' ? action.volume : '');
    const [problem, setProblem] = useState('');
    const title = action.kind === 'add' ? 'Thêm tập mới' : action.kind === 'rename' ? 'Đổi tên tập' : `Chuyển ${action.count} chương`;
    const submit = (event: FormEvent) => {
        event.preventDefault();
        const value = name.trim();
        const taken = action.kind !== 'move' && volumes.includes(value) && !(action.kind === 'rename' && value === action.volume);
        setProblem(taken ? 'Tên tập này đã có rồi.' : '');
        if (value && !taken) onSubmit(value);
    };
    return <Dialog title={title} label={title} size="small" busy={busy} onClose={onClose}>
        <form onSubmit={submit}>
            <label className="field">{action.kind === 'move' ? 'Tập đích, chọn hoặc nhập tên mới' : 'Tên tập'}
                <input type="text" required autoFocus maxLength={100} list={action.kind === 'move' ? 'studio-volume-options' : undefined} value={name} disabled={busy} onChange={event => setName(event.target.value)} /></label>
            <datalist id="studio-volume-options">{volumes.map(volume => <option value={volume} key={volume} />)}</datalist>
            {action.kind === 'add' && <p className="muted">Tập mới có sẵn một chương nháp trống.</p>}
            {(problem || error) && <p className="form-error" role="alert">{problem || error}</p>}
            <div className="dialog-actions">
                <button type="button" className="outline-btn" disabled={busy} onClick={onClose}>Hủy</button>
                <button type="submit" className="primary-btn" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
            </div>
        </form>
    </Dialog>;
}

export function ScheduleDialog({ current, busy, error, needsApproval, onClose, onSubmit }: {
    current: string | null; busy: boolean; error: string; needsApproval: boolean; onClose: () => void; onSubmit: (time: string) => void;
}) {
    const [value, setValue] = useState(() => toLocalDatetime(current));
    const [problem, setProblem] = useState('');
    const submit = (event: FormEvent) => {
        event.preventDefault();
        const date = new Date(value);
        if (!value || !Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) { setProblem('Hãy chọn thời gian trong tương lai.'); return; }
        setProblem('');
        onSubmit(date.toISOString());
    };
    return <Dialog title="Hẹn giờ đăng chương" label="Hẹn giờ đăng chương" size="small" busy={busy} onClose={onClose}>
        <form noValidate onSubmit={submit}>
            <label className="field">Ngày giờ đăng (giờ {Intl.DateTimeFormat().resolvedOptions().timeZone})
                <input type="datetime-local" required value={value} disabled={busy} onChange={event => setValue(event.target.value)} /></label>
            <p className="muted">{needsApproval ? 'Chương phải được duyệt trước giờ hẹn. Nếu duyệt trễ, chương đăng ngay khi được duyệt.' : 'Đến giờ này chương tự đăng.'}</p>
            {(problem || error) && <p className="form-error" role="alert">{problem || error}</p>}
            <div className="dialog-actions">
                <button type="button" className="outline-btn" disabled={busy} onClick={onClose}>Hủy</button>
                <button type="submit" className="primary-btn" disabled={busy}>{busy ? 'Đang lưu…' : needsApproval ? 'Gửi duyệt kèm lịch đăng' : 'Lưu lịch đăng'}</button>
            </div>
        </form>
    </Dialog>;
}

export function ImageDialog({ onClose, onInsert }: { onClose: () => void; onInsert: (url: string) => void }) {
    const [url, setUrl] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const upload = async (file: File) => {
        setBusy(true); setError('');
        try { onInsert(await uploadImage(file, 'chapter')); }
        catch (problem) { setError(errorMessage(problem)); setBusy(false); }
    };
    return <Dialog title="Chèn ảnh minh họa" label="Chèn ảnh minh họa" size="small" busy={busy} onClose={onClose}>
        <form onSubmit={event => { event.preventDefault(); onInsert(url.trim()); }}>
            <label className="outline-btn file-button">{busy ? 'Đang tải ảnh lên…' : 'Chọn ảnh từ máy'}
                <input type="file" accept="image/*" disabled={busy} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void upload(file); }} /></label>
            <label className="field">Hoặc dán địa chỉ ảnh<input type="url" pattern="https?://\S+" placeholder="https://" value={url} disabled={busy} onChange={event => setUrl(event.target.value)} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="dialog-actions">
                <button type="button" className="outline-btn" disabled={busy} onClick={onClose}>Hủy</button>
                <button type="submit" className="primary-btn" disabled={busy || !url.trim()}>Chèn ảnh</button>
            </div>
        </form>
    </Dialog>;
}
