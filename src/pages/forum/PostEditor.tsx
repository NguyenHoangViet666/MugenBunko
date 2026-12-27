import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Dialog } from '../../components/Dialog';
import { Icons } from '../../components/Icons';
import { splitImages } from '../../../shared/forum';
import { PostImages } from './PostImages';
import { PostText } from './PostText';

interface PostEditorProps {
    label: string;
    placeholder?: string;
    value: string;
    onChange: (value: string) => void;
    maxLength: number;
    rows?: number;
    autoFocus?: boolean;
}

/** Ô soạn thảo của diễn đàn: chữ thường kèm vài dấu định dạng, có xem trước. */
export function PostEditor({ label, placeholder, value, onChange, maxLength, rows = 6, autoFocus }: PostEditorProps) {
    const ref = useRef<HTMLTextAreaElement>(null);
    const [preview, setPreview] = useState(false);
    const [asking, setAsking] = useState<{ kind: 'link' | 'image'; text: string; start: number; end: number } | null>(null);

    const replace = (start: number, end: number, before: string, text: string, after: string) => {
        onChange((value.slice(0, start) + before + text + after + value.slice(end)).slice(0, maxLength));
        requestAnimationFrame(() => {
            ref.current?.focus();
            ref.current?.setSelectionRange(start + before.length, start + before.length + text.length);
        });
    };
    const selection = () => {
        const { selectionStart: start = value.length, selectionEnd: end = value.length } = ref.current || {};
        return { start, end, text: value.slice(start, end) };
    };
    const wrap = (before: string, after: string) => { const { start, end, text } = selection(); replace(start, end, before, text, after); };
    const insertAddress = (url: string, text: string) => {
        if (!asking) return;
        setAsking(null);
        if (asking.kind === 'link') replace(asking.start, asking.end, '[', text, `](${url})`);
        else replace(asking.end, asking.end, `[img]${url}[/img]`, '', '');
    };
    const { text, images } = splitImages(value);

    return <div className="post-editor">
        <div className="post-editor-toolbar" role="toolbar" aria-label="Định dạng">
            <button type="button" disabled={preview} aria-label="In đậm" title="In đậm" onClick={() => wrap('**', '**')}><strong>B</strong></button>
            <button type="button" disabled={preview} aria-label="In nghiêng" title="In nghiêng" onClick={() => wrap('*', '*')}><em>I</em></button>
            <button type="button" disabled={preview} aria-label="Chèn liên kết" title="Chèn liên kết" onClick={() => setAsking({ kind: 'link', ...selection() })}><Icons.Link size={15} /></button>
            <button type="button" disabled={preview} aria-label="Chèn ảnh từ địa chỉ web" title="Chèn ảnh từ địa chỉ web" onClick={() => setAsking({ kind: 'image', ...selection() })}><Icons.Image size={15} /></button>
            <button type="button" disabled={preview} title="Che phần đang chọn, người đọc bấm mới hiện" onClick={() => wrap('[spoiler]', '[/spoiler]')}>Che spoil</button>
            <button type="button" className="post-editor-preview" aria-pressed={preview} onClick={() => setPreview(open => !open)}>{preview ? 'Viết tiếp' : 'Xem trước'}</button>
        </div>
        {preview ? <div className="post-editor-result">{value.trim() ? <><p className="post-text"><PostText source={text} /></p><PostImages images={images} /></> : <p className="muted">Chưa có gì để xem.</p>}</div>
            : <textarea ref={ref} aria-label={label} placeholder={placeholder} rows={rows} maxLength={maxLength} autoFocus={autoFocus} value={value} onChange={event => onChange(event.target.value)} />}
        {asking && <AddressDialog kind={asking.kind} text={asking.text} onClose={() => setAsking(null)} onSubmit={insertAddress} />}
    </div>;
}

function AddressDialog({ kind, text, onClose, onSubmit }: { kind: 'link' | 'image'; text: string; onClose: () => void; onSubmit: (url: string, text: string) => void }) {
    const [url, setUrl] = useState('');
    const [label, setLabel] = useState(text);
    const title = kind === 'link' ? 'Chèn liên kết' : 'Chèn ảnh từ địa chỉ web';
    const submit = (event: FormEvent) => {
        // Hộp này nằm trong form viết bài: không để nó gửi luôn cả bài.
        event.preventDefault(); event.stopPropagation();
        onSubmit(url.trim(), label.trim() || url.trim());
    };
    return <Dialog title={title} label={title} size="small" onClose={onClose}>
        <form onSubmit={submit}>
            <label className="field">Địa chỉ<input type="url" required autoFocus pattern="https?://\S+" placeholder="https://" value={url} onChange={event => setUrl(event.target.value)} /></label>
            {kind === 'link' && <label className="field">Chữ hiển thị<input type="text" maxLength={200} value={label} onChange={event => setLabel(event.target.value)} /></label>}
            <div className="dialog-actions">
                <button type="button" className="outline-btn" onClick={onClose}>Hủy</button>
                <button type="submit" className="primary-btn">Chèn</button>
            </div>
        </form>
    </Dialog>;
}
