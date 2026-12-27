import { useState } from 'react';
import { Icons } from '../../components/Icons';
import type { Chapter } from '../../types';
import { plainText } from '../../utils/plainText';
import { chapterStatus, volumeOf } from './chapterStatus';
import type { VolumeAction } from './StudioDialogs';

interface ChapterTreeProps {
    chapters: Chapter[];
    volumes: string[];
    selectedId: number | null;
    marked: Set<number>;
    busy: boolean;
    canWrite: boolean;
    onMark: (ids: Set<number>) => void;
    onSelect: (id: number) => void;
    onCreate: (volume?: string) => void;
    onMove: (id: number, direction: -1 | 1) => void;
    onVolume: (action: VolumeAction) => void;
    onDeleteVolume: (volume: string) => void;
}

const toggled = <T,>(items: Set<T>, item: T) => { const next = new Set(items); if (!next.delete(item)) next.add(item); return next; };

export function ChapterTree({ chapters, volumes, selectedId, marked, busy, canWrite, onMark, onSelect, onCreate, onMove, onVolume, onDeleteVolume }: ChapterTreeProps) {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');
    const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
    const visible = chapters.filter(chapter => (filter === 'all' || chapter.status === filter) && plainText(`${chapter.title} ${volumeOf(chapter)}`).includes(plainText(search.trim())));

    return <section className="studio-panel">
        <div className="studio-panel-heading"><h2>Mục lục</h2>
            <button type="button" className="primary-btn small" disabled={busy || !canWrite} onClick={() => onCreate()}><Icons.Plus size={14} /> Chương</button></div>
        {chapters.length > 0 && <div className="studio-filters">
            <input type="search" aria-label="Tìm chương hoặc tập" value={search} placeholder="Tìm chương, tập" onChange={event => setSearch(event.target.value)} />
            <select aria-label="Lọc theo trạng thái" value={filter} onChange={event => setFilter(event.target.value)}>
                <option value="all">Tất cả ({chapters.length})</option>
                {Object.entries(chapterStatus).map(([status, label]) => <option key={status} value={status}>{label} ({chapters.filter(chapter => chapter.status === status).length})</option>)}
            </select>
        </div>}
        <div className="studio-actions">
            <button type="button" className="outline-btn small" disabled={busy || !canWrite} onClick={() => onVolume({ kind: 'add' })}><Icons.FolderPlus size={14} /> Tập mới</button>
            {marked.size > 0 && <>
                <button type="button" className="outline-btn small" disabled={busy} onClick={() => onVolume({ kind: 'move', count: marked.size })}>Chuyển {marked.size} chương</button>
                <button type="button" className="text-action" onClick={() => onMark(new Set())}>Bỏ chọn</button>
            </>}
        </div>
        <div className="studio-tree">
            {volumes.map(volume => {
                const items = visible.filter(chapter => volumeOf(chapter) === volume);
                if (!items.length) return null;
                const open = !collapsed.has(volume);
                return <div key={volume} className="studio-volume">
                    <div className="studio-volume-heading">
                        <button type="button" className="studio-volume-toggle" aria-expanded={open} onClick={() => setCollapsed(toggled(collapsed, volume))}>
                            <Icons.ChevronRight size={14} /><span>{volume}</span><small>{items.length}</small></button>
                        <button type="button" className="studio-icon-btn" aria-label={`Thêm chương vào ${volume}`} title="Thêm chương" disabled={busy || !canWrite} onClick={() => onCreate(volume)}><Icons.Plus size={14} /></button>
                        <button type="button" className="studio-icon-btn" aria-label={`Đổi tên ${volume}`} title="Đổi tên tập" disabled={busy} onClick={() => onVolume({ kind: 'rename', volume })}><Icons.Edit size={14} /></button>
                        <button type="button" className="studio-icon-btn studio-danger" aria-label={`Xóa ${volume}`} title="Xóa tập" disabled={busy} onClick={() => onDeleteVolume(volume)}><Icons.Trash size={14} /></button>
                    </div>
                    {open && <ul>{items.map(chapter => <li key={chapter.id} className={`studio-chapter-row ${chapter.id === selectedId ? 'selected' : ''}`}>
                        <input type="checkbox" aria-label={`Chọn ${chapter.title}`} checked={marked.has(chapter.id)} disabled={busy} onChange={() => onMark(toggled(marked, chapter.id))} />
                        <button type="button" className="studio-chapter-select" disabled={busy} aria-current={chapter.id === selectedId ? 'true' : undefined} onClick={() => onSelect(chapter.id)}>
                            <span>{chapter.title}</span>
                            <small className={`studio-badge ${chapter.status}`}>{chapterStatus[chapter.status]}</small>
                            {chapter.scheduled_release && <small>{new Date(chapter.scheduled_release).toLocaleString('vi-VN')}</small>}</button>
                        <div className="studio-order-buttons">
                            <button type="button" className="studio-icon-btn" aria-label={`Đưa ${chapter.title} lên`} disabled={busy || chapters[0]?.id === chapter.id} onClick={() => onMove(chapter.id, -1)}>↑</button>
                            <button type="button" className="studio-icon-btn" aria-label={`Đưa ${chapter.title} xuống`} disabled={busy || chapters.at(-1)?.id === chapter.id} onClick={() => onMove(chapter.id, 1)}>↓</button>
                        </div>
                    </li>)}</ul>}
                </div>;
            })}
            {!visible.length && <div className="studio-tree-empty">
                <p>{chapters.length ? 'Không có chương nào khớp.' : 'Truyện này chưa có chương nào.'}</p>
                {chapters.length > 0 && <button type="button" className="text-action" onClick={() => { setSearch(''); setFilter('all'); }}>Xóa bộ lọc</button>}
            </div>}
        </div>
    </section>;
}
