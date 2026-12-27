import { useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../../api/client';
import { Icons } from '../../components/Icons';
import { useFeedback } from '../../state/feedback';
import { useGenres } from '../../state/genres';
import { SectionHeading } from '../staff/ListParts';
import type { Staff } from '../staff/useStaff';

export function GenresAndTags({ staff }: { staff: Staff }) {
    const { confirm } = useFeedback();
    const { genres, setGenres } = useGenres();
    const [name, setName] = useState('');
    const [merge, setMerge] = useState({ from: '', to: '' });
    const from = merge.from.trim();
    const to = merge.to.trim();
    const add = async (event: FormEvent) => {
        event.preventDefault();
        const genre = name.trim();
        if (await staff.run('Đang thêm thể loại', `Đã thêm thể loại ${genre}.`, () => api('/admin/genres', { method: 'POST', body: { name: genre }, fallback: 'Không thể thêm thể loại.' }))) { setGenres([...genres, genre]); setName(''); }
    };
    const remove = async (genre: string) => {
        if (!await confirm(`Xóa thể loại “${genre}”? Truyện vẫn giữ nhãn cũ, nhưng thể loại này không còn trong bộ lọc.`)) return;
        if (await staff.run('Đang xóa thể loại', `Đã xóa thể loại ${genre}.`, () => api(`/admin/genres/${encodeURIComponent(genre)}`, { method: 'DELETE', fallback: 'Không thể xóa thể loại.' }))) setGenres(genres.filter(item => item !== genre));
    };
    const mergeTags = async (event: FormEvent) => {
        event.preventDefault();
        if (!await confirm(`Thay mọi thẻ “${from}” bằng “${to}”? Thao tác này không hoàn tác được.`)) return;
        if (await staff.run('Đang gộp thẻ', 'Đã gộp thẻ.', () => api('/admin/tags/merge', { method: 'POST', body: { fromTag: from, toTag: to }, fallback: 'Không thể gộp thẻ.' }))) setMerge({ from: '', to: '' });
    };
    return <>
        <SectionHeading title={`${genres.length} thể loại`} />
        <form className="admin-inline-form" onSubmit={event => void add(event)}>
            <label className="sr-only" htmlFor="admin-new-genre">Tên thể loại mới</label>
            <input id="admin-new-genre" placeholder="Tên thể loại mới" maxLength={100} value={name} onChange={event => setName(event.target.value)} />
            <button className="primary-btn small" disabled={staff.locked || !name.trim()}>Thêm thể loại</button>
        </form>
        <ul className="admin-genre-list">{genres.map(genre => <li key={genre}><span>{genre}</span>
            <button type="button" className="admin-icon-button" aria-label={`Xóa thể loại ${genre}`} disabled={staff.locked} onClick={() => void remove(genre)}><Icons.X size={16} /></button></li>)}</ul>
        <SectionHeading divider title="Gộp thẻ trùng nghĩa" note="Thẻ cũ được thay bằng thẻ đích trên mọi tác phẩm." />
        <form className="admin-form admin-merge-form" onSubmit={event => void mergeTags(event)}>
            <div className="admin-form-row">
                <label>Thẻ cần gộp<input id="admin-tag-from" placeholder="Ví dụ: isekai" value={merge.from} onChange={event => setMerge({ ...merge, from: event.target.value })} /></label>
                <label>Thẻ đích<input id="admin-tag-to" placeholder="Ví dụ: chuyển sinh" value={merge.to} onChange={event => setMerge({ ...merge, to: event.target.value })} /></label>
            </div>
            <div className="admin-form-actions"><button className="primary-btn small" disabled={staff.locked || !from || !to || from === to}>Gộp thẻ</button></div>
        </form>
    </>;
}
