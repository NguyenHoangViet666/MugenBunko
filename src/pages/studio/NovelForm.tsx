import { useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorMessage } from '../../api/client';
import { uploadImage } from '../../api/upload';
import BunkoCover from '../../components/BunkoCover';
import { Dialog } from '../../components/Dialog';
import { useFeedback } from '../../state/feedback';
import { useGenres } from '../../state/genres';
import type { Novel } from '../../types';
import { hasUploadedCover } from '../../utils/bunkoCover';

const DEFAULT_COVER = '/assets/default_novel_cover.png';
const splitGenres = (genre?: string) => (genre || '').split(',').map(name => name.trim()).filter(Boolean);

interface NovelFormProps {
    /** Không có truyện: tạo mới. */
    novel?: Novel;
    author: string;
    onClose: () => void;
    onSaved: (novelId: number) => void;
}

export function NovelForm({ novel, author, onClose, onSaved }: NovelFormProps) {
    const { genres } = useGenres();
    const { showToast } = useFeedback();
    const before = splitGenres(novel?.genre);
    const [title, setTitle] = useState(novel?.title || '');
    const [chosen, setChosen] = useState<string[]>(before);
    const [status, setStatus] = useState<string>(novel ? novel.status === 'ongoing' ? 'active' : novel.status : 'active');
    const [type, setType] = useState<string>(novel?.type || 'series');
    const [cover, setCover] = useState(novel && hasUploadedCover(novel.cover) ? novel.cover : DEFAULT_COVER);
    const [summary, setSummary] = useState(novel?.summary || '');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const label = novel ? 'Sửa thông tin truyện' : 'Tạo truyện mới';
    const options = [...new Set([...genres, ...chosen])].sort((a, b) => a.localeCompare(b, 'vi'));

    const run = async (work: () => Promise<void>) => {
        setBusy(true); setError('');
        try { await work(); }
        catch (problem) { setError(errorMessage(problem)); }
        finally { setBusy(false); }
    };
    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!chosen.length) { setError('Chọn ít nhất một thể loại.'); return; }
        void run(async () => {
            const genreTags = new Set(before.map(name => name.toLowerCase()));
            const kept = novel ? (novel.tags || []).filter(tag => !genreTags.has(tag.toLowerCase())) : ['light novel'];
            const body = { title: title.trim(), cover, summary, genre: chosen.join(', '), tags: [...new Set([...chosen.map(name => name.toLowerCase()), ...kept])].slice(0, 20), type, status };
            const saved = await api<{ novelId?: number }>(novel ? `/novels/${novel.id}` : '/novels', { method: novel ? 'PUT' : 'POST', body, fallback: 'Chưa lưu được truyện.' });
            showToast(novel ? 'Đã lưu thông tin truyện.' : 'Đã tạo truyện. Viết chương đầu tiên thôi.');
            onSaved(novel?.id ?? saved.novelId!);
        });
    };

    return <Dialog title={label} label={label} busy={busy} onClose={onClose}>
        <form className="novel-form" onSubmit={submit}>
            <label className="field">Tên truyện<input type="text" required autoFocus maxLength={255} value={title} onChange={event => setTitle(event.target.value)} /></label>
            <fieldset className="novel-form-genres"><legend>Thể loại</legend>
                {options.map(name => <label key={name}><input type="checkbox" checked={chosen.includes(name)}
                    onChange={event => setChosen(event.target.checked ? [...chosen, name] : chosen.filter(item => item !== name))} /> {name}</label>)}
            </fieldset>
            <div className="field-row">
                <label className="field">Tình trạng<select value={status} onChange={event => setStatus(event.target.value)}>
                    <option value="active">Đang ra</option><option value="completed">Trọn bộ</option><option value="paused">Tạm ngưng</option>
                    {status === 'suspended' && <option value="suspended">Bị khóa</option>}
                </select></label>
                <label className="field">Độ dài<select value={type} onChange={event => setType(event.target.value)}>
                    <option value="series">Truyện dài</option><option value="oneshot">Truyện ngắn</option>
                </select></label>
            </div>
            <div className="novel-form-cover">
                <BunkoCover novel={{ id: novel?.id || 0, title: title || 'Tên truyện', cover, genre: chosen.join(', '), author, status, type } as Novel} alt="" />
                <div>
                    <p className="field-label">Bìa</p>
                    <p className="muted">{hasUploadedCover(cover) ? 'Đang dùng ảnh bạn tải lên.' : 'Chưa có ảnh thì web tự vẽ bìa theo thể loại.'}</p>
                    <div className="studio-actions">
                        <label className="outline-btn small file-button">Tải ảnh bìa<input type="file" accept="image/*" disabled={busy} onChange={event => {
                            const file = event.target.files?.[0];
                            event.target.value = '';
                            if (file) void run(async () => setCover(await uploadImage(file, 'cover')));
                        }} /></label>
                        {hasUploadedCover(cover) && <button type="button" className="outline-btn small" disabled={busy} onClick={() => setCover(DEFAULT_COVER)}>Dùng bìa tự vẽ</button>}
                    </div>
                </div>
            </div>
            <label className="field">Tóm tắt<textarea rows={5} maxLength={20000} value={summary} onChange={event => setSummary(event.target.value)} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="dialog-actions">
                <button type="button" className="outline-btn" disabled={busy} onClick={onClose}>Hủy</button>
                <button type="submit" className="primary-btn" disabled={busy || !title.trim()}>{busy ? 'Đang lưu…' : novel ? 'Lưu thông tin' : 'Tạo truyện'}</button>
            </div>
        </form>
    </Dialog>;
}
