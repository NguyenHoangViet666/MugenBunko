import BunkoCover from '../../components/BunkoCover';
import { Icons } from '../../components/Icons';
import type { Novel } from '../../types';

interface NovelPickerProps {
    novels: Novel[];
    selectedId: number | null;
    busy: boolean;
    canWrite: boolean;
    onSelect: (id: number) => void;
    onCreate: () => void;
    onEdit: (novel: Novel) => void;
    onDelete: (novel: Novel) => void;
}

export function NovelPicker({ novels, selectedId, busy, canWrite, onSelect, onCreate, onEdit, onDelete }: NovelPickerProps) {
    return <section className="studio-panel">
        <div className="studio-panel-heading"><h2>Truyện của bạn</h2>
            <button type="button" className="primary-btn small" disabled={!canWrite || busy} onClick={onCreate}><Icons.Plus size={14} /> Tạo truyện</button></div>
        {novels.length ? <ul className="studio-novels">{novels.map(novel => <li className={`studio-novel-row ${novel.id === selectedId ? 'selected' : ''}`} key={novel.id}>
            <button type="button" className="studio-novel-select" disabled={busy} aria-pressed={novel.id === selectedId} onClick={() => onSelect(novel.id)}>
                <BunkoCover novel={novel} alt="" />
                <span>{novel.title}<small>{novel.chapters?.length || 0} chương{novel.status === 'suspended' ? ', đang bị khóa' : ''}</small></span></button>
            <button type="button" className="studio-icon-btn" title="Sửa thông tin truyện" aria-label={`Sửa thông tin ${novel.title}`} disabled={busy} onClick={() => onEdit(novel)}><Icons.Edit size={15} /></button>
            <button type="button" className="studio-icon-btn studio-danger" title="Xóa truyện" aria-label={`Xóa ${novel.title}`} disabled={busy} onClick={() => onDelete(novel)}><Icons.Trash size={15} /></button>
        </li>)}</ul> : <p className="muted">Bạn chưa có truyện nào.</p>}
    </section>;
}
