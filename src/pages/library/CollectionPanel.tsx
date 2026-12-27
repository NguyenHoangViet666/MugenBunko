import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorMessage } from '../../api/client';
import { NovelShelfCard } from '../../components/NovelShelfCard';
import { useReading } from '../../state/reading';
import type { Novel } from '../../types';
import { getReadingProgress } from '../../utils/readingProgress';
import type { Collection } from './CollectionEditor';

interface CollectionPanelProps {
    collection: Collection;
    username: string;
    novels: Novel[];
    busy: boolean;
    /** Kết quả tìm kiếm được gửi lên trên để kệ vẽ được bìa của truyện vừa thêm. */
    onFound: (novels: Novel[]) => void;
    onChange: (novelId: number, action: 'add' | 'remove') => Promise<boolean>;
    onClose: () => void;
}

/** Bên trong một kệ sách: tìm để thêm truyện, đọc tiếp hoặc bỏ ra. */
export function CollectionPanel({ collection, username, novels, busy, onFound, onChange, onClose }: CollectionPanelProps) {
    const { startReading } = useReading();
    const [search, setSearch] = useState('');
    const [choice, setChoice] = useState('');
    const [found, setFound] = useState<{ query: string | null; novels: Novel[]; error: string }>({ query: null, novels: [], error: '' });
    const query = search.trim();
    const searching = found.query !== query;
    useEffect(() => {
        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const data = await api<{ novels: Novel[] }>(`/novels/catalog?${new URLSearchParams({ q: query, limit: '20' })}`, { signal: controller.signal, fallback: 'Không thể tìm truyện. Hãy thử lại.' });
                onFound(data.novels);
                setFound({ query, novels: data.novels, error: '' });
            } catch (error) { if (!controller.signal.aborted) setFound({ query, novels: [], error: errorMessage(error) }); }
        }, 220);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [query, onFound]);
    const add = async (event: FormEvent) => {
        event.preventDefault();
        if (choice && await onChange(Number(choice), 'add')) setChoice('');
    };

    return <div className="selected-collection-panel">
        <div className="section-heading-row"><div><h3>{collection.name}</h3>{collection.description && <p>{collection.description}</p>}</div>
            <button className="outline-btn small" onClick={onClose}>Thu gọn</button></div>
        <form className="collection-add-form" onSubmit={event => void add(event)}>
            <input aria-label="Tìm truyện để thêm" placeholder="Tìm truyện…" value={search} onChange={event => { setSearch(event.target.value); setChoice(''); }} />
            <select aria-label="Truyện cần thêm" disabled={searching} value={choice} onChange={event => setChoice(event.target.value)}>
                <option value="">{searching ? 'Đang tìm…' : 'Chọn truyện để thêm vào kệ'}</option>
                {found.novels.filter(novel => !collection.novelIds.includes(novel.id)).map(novel => <option key={novel.id} value={novel.id}>{novel.title}</option>)}</select>
            <button className="primary-btn small" disabled={busy || searching || !choice}>Thêm vào kệ</button>
        </form>
        {found.error && <p role="alert">{found.error}</p>}
        <div className="shelf-card-grid">{collection.novelIds.map(id => {
            const novel = novels.find(item => item.id === id);
            if (!novel) return null;
            const progress = getReadingProgress(username, novel);
            return <NovelShelfCard key={id} novel={novel} progress={progress} onRead={() => startReading(id, progress?.chapterIndex || 0)}
                onRemove={() => { if (!busy) void onChange(id, 'remove'); }} />;
        })}</div>
        {!collection.novelIds.length && <p className="muted">Kệ còn trống. Chọn một truyện ở trên để bắt đầu.</p>}
    </div>;
}
