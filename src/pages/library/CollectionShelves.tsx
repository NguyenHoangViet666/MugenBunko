import { useCallback, useMemo, useState } from 'react';
import { api, errorMessage } from '../../api/client';
import { paths } from '../../app/paths';
import BunkoCover from '../../components/BunkoCover';
import { Icons } from '../../components/Icons';
import { PageError, PageLoading } from '../../components/LoadState';
import { useRemote } from '../../hooks/useRemote';
import { useFeedback } from '../../state/feedback';
import type { Novel, User } from '../../types';
import { hasUploadedCover } from '../../utils/bunkoCover';
import { publishedChapterCount } from '../../utils/novelSummary';
import { CollectionEditor } from './CollectionEditor';
import type { Collection, CollectionFields } from './CollectionEditor';
import { CollectionPanel } from './CollectionPanel';

const uniqueNovels = (...groups: Novel[][]) => [...new Map(groups.flat().map(novel => [novel.id, novel])).values()];

export default function CollectionShelves({ currentUser, novels }: { currentUser: User; novels: Novel[] }) {
    const { showToast, confirm } = useFeedback();
    const { data, error, loading, reload } = useRemote<Collection[]>('/library/collections', { fallback: 'Không thể tải các kệ sách.' });
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [editing, setEditing] = useState<Collection | 'new' | null>(null);
    const [busy, setBusy] = useState(false);
    const [found, setFound] = useState<Novel[]>([]);
    const remember = useCallback((next: Novel[]) => setFound(previous => uniqueNovels(previous, next)), []);
    const known = useMemo(() => uniqueNovels(found, novels), [found, novels]);
    const collections = data || [];
    const selected = collections.find(collection => collection.id === selectedId);

    /** Trả về câu báo lỗi, hoặc chuỗi rỗng khi đã lưu. */
    const send = async (path: string, method: 'POST' | 'PUT' | 'DELETE', body?: unknown) => {
        setBusy(true);
        try { await api(`/library/collections${path}`, { method, body, fallback: 'Chưa lưu được thay đổi. Hãy thử lại.' }); await reload(true); return ''; }
        catch (problem) { return errorMessage(problem); }
        finally { setBusy(false); }
    };
    const save = (fields: CollectionFields) => editing === 'new' ? send('', 'POST', fields) : send(`/${editing!.id}`, 'PUT', fields);
    const changeNovel = async (novelId: number, action: 'add' | 'remove') => {
        const problem = await send(`/${selectedId}/novels/${novelId}`, action === 'add' ? 'PUT' : 'DELETE');
        if (problem) showToast(problem);
        return !problem;
    };
    const remove = async (collection: Collection) => {
        if (!await confirm(`Xóa kệ “${collection.name}”? Truyện trong kệ vẫn còn trong tủ sách.`)) return;
        const problem = await send(`/${collection.id}`, 'DELETE');
        if (problem) showToast(problem); else if (selectedId === collection.id) setSelectedId(null);
    };
    const share = async (collection: Collection) => {
        const url = window.location.origin + paths.collection(collection.shareId);
        try { await navigator.clipboard.writeText(url); showToast('Đã sao chép liên kết kệ sách.'); }
        catch { showToast(url); }
    };

    return <section className="collection-shelves" aria-label="Kệ sách tự xếp">
        <div className="section-heading-row"><h2>Kệ sách tự xếp</h2><button className="primary-btn" onClick={() => setEditing('new')}><Icons.Plus size={15} /> Tạo kệ sách</button></div>
        {loading && !data ? <PageLoading /> : error && !data ? <PageError message={error} onRetry={() => void reload(true)} /> : <>
            <div className="collection-grid">{collections.map(collection => <CollectionTile key={collection.id} collection={collection} selected={selectedId === collection.id} busy={busy}
                novels={collection.novelIds.flatMap(id => known.find(novel => novel.id === id) || []).slice(0, 3)}
                onSelect={() => setSelectedId(selectedId === collection.id ? null : collection.id)} onEdit={() => setEditing(collection)}
                onShare={() => void share(collection)} onRemove={() => void remove(collection)} />)}</div>
            {!collections.length && <div className="collection-empty"><p>Chưa có kệ nào. Tạo một kệ để gom truyện theo ý bạn, ví dụ “Để dành cuối tuần”.</p></div>}
            {selected && <CollectionPanel key={selected.id} collection={selected} username={currentUser.username} novels={known} busy={busy}
                onFound={remember} onChange={changeNovel} onClose={() => setSelectedId(null)} />}
        </>}
        {editing && <CollectionEditor collection={editing === 'new' ? undefined : editing} coverChoices={known.filter(novel => novel.status !== 'suspended' && publishedChapterCount(novel) > 0)}
            onSave={save} onClose={() => setEditing(null)} />}
    </section>;
}

interface CollectionTileProps { collection: Collection; novels: Novel[]; selected: boolean; busy: boolean; onSelect: () => void; onEdit: () => void; onShare: () => void; onRemove: () => void }

function CollectionTile({ collection, novels, selected, busy, onSelect, onEdit, onShare, onRemove }: CollectionTileProps) {
    return <article className={`collection-tile ${selected ? 'selected' : ''}`}>
        <button className="collection-select-button" onClick={onSelect} aria-pressed={selected}>
            <div className="collection-art">{hasUploadedCover(collection.cover) ? <img src={collection.cover} alt="" loading="lazy" />
                : novels.length ? <div className="collection-art-shelf">{novels.map(novel => <BunkoCover key={novel.id} novel={novel} alt="" loading="lazy" />)}</div> : <Icons.Book size={36} />}
                <span>{collection.novelIds.length} truyện</span></div>
            <div className="collection-tile-text"><h3>{collection.name}</h3><p>{collection.description || (collection.isPublic ? 'Ai có liên kết cũng xem được' : 'Chỉ mình bạn thấy')}</p></div>
        </button>
        <div className="collection-tile-actions">
            <button className="text-action" onClick={onEdit}>Chỉnh sửa</button>
            {collection.isPublic && <button className="text-action" onClick={onShare}>Chia sẻ</button>}
            <button className="text-action danger" disabled={busy} onClick={onRemove}>Xóa kệ</button>
        </div>
    </article>;
}
