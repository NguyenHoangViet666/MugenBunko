import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { api, errorMessage } from '../../api/client';
import { Icons } from '../../components/Icons';
import { PageError, PageLoading } from '../../components/LoadState';
import { NovelCard, NovelRow } from '../../components/NovelCard';
import { useDebounced } from '../../hooks/useDebounced';
import { useRemote } from '../../hooks/useRemote';
import { useGenres } from '../../state/genres';
import { useFeedback } from '../../state/feedback';
import type { Novel } from '../../types';
import { Pagination } from './Pagination';
import '../../styles/explore.css';

interface Catalog { novels: Novel[]; total: number }
const PAGE_SIZE = 12;
const VIEW_KEY = 'mugen_explore_view';
const defaults = { genre: 'Tất cả', type: 'all', status: 'all', sort: 'reads' };
type FilterName = keyof typeof defaults;

const statuses = [['all', 'Mọi tình trạng'], ['ongoing', 'Đang ra'], ['completed', 'Trọn bộ']];
const types = [['all', 'Dài và ngắn'], ['series', 'Truyện dài'], ['oneshot', 'Truyện ngắn']];
const sorts = [['reads', 'Đọc nhiều'], ['new', 'Mới đăng'], ['rating', 'Điểm cao']];

export default function Explore() {
    const [params, setParams] = useSearchParams();
    const { genres } = useGenres();
    const { showToast } = useFeedback();
    const [view, setView] = useState(() => localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid');
    const [picked, setPicked] = useState<Novel | null>(null);
    const [picking, setPicking] = useState(false);
    const value = (name: FilterName) => params.get(name) || defaults[name];
    const keyword = params.get('q')?.trim() || '';
    const page = Math.max(1, Number.parseInt(params.get('page') || '1', 10) || 1);
    const request = useDebounced(`/novels/catalog?${new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), genre: value('genre'), type: value('type'), status: value('status'), sort: value('sort'), q: keyword })}`);
    const { data, error, reload } = useRemote<Catalog>(request, { fallback: 'Không thể tải danh mục truyện.' });
    const pages = Math.max(1, Math.ceil((data?.total || 0) / PAGE_SIZE));

    const change = (name: FilterName | 'page' | 'q', next: string) => setParams(current => {
        const updated = new URLSearchParams(current);
        if (!next || next === defaults[name as FilterName] || (name === 'page' && next === '1')) updated.delete(name); else updated.set(name, next);
        if (name !== 'page') updated.delete('page');
        return updated;
    }, { replace: name !== 'page' });
    const goToPage = (next: number) => { change('page', String(next)); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    const chooseView = (next: 'grid' | 'list') => { setView(next); localStorage.setItem(VIEW_KEY, next); };
    const pickRandom = async () => {
        setPicking(true);
        try {
            const result = await api<Catalog>('/novels/catalog?random=1&limit=1', { fallback: 'Chưa bốc được truyện nào. Hãy thử lại.' });
            setPicked(result.novels[0] || null);
            if (!result.novels[0]) showToast('Thư viện chưa có truyện nào.');
        } catch (problem) { showToast(errorMessage(problem)); }
        finally { setPicking(false); }
    };

    const filtered = keyword || (Object.keys(defaults) as FilterName[]).some(name => name !== 'sort' && value(name) !== defaults[name]);
    const genre = value('genre');
    const select = (name: FilterName, label: string, options: string[][]) => <select aria-label={label} value={value(name)} onChange={event => change(name, event.target.value)}>
        {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select>;

    return <div className="page-view explore-layout">
        <header className="explore-heading">
            <h1>{keyword ? `Tìm “${keyword}”` : genre !== defaults.genre ? genre : 'Khám phá'}</h1>
            <button type="button" className="outline-btn" disabled={picking} onClick={() => void pickRandom()}><Icons.RefreshCw size={15} /> {picked ? 'Bốc truyện khác' : 'Bốc đại một truyện'}</button>
        </header>
        {picked && <div className="explore-picked"><NovelRow novel={picked} /></div>}
        <div className="explore-filter-bar" role="group" aria-label="Bộ lọc truyện">
            {select('genre', 'Thể loại', [[defaults.genre, 'Mọi thể loại'], ...[...new Set([...genres, ...(genre === defaults.genre ? [] : [genre])])].map(name => [name, name])])}
            {select('status', 'Tình trạng', statuses)}
            {select('type', 'Độ dài', types)}
            {select('sort', 'Sắp xếp', sorts)}
            <div className="explore-view-toggle" role="group" aria-label="Cách hiển thị">
                <button type="button" aria-pressed={view === 'grid'} aria-label="Dạng lưới" title="Dạng lưới" onClick={() => chooseView('grid')}><Icons.Grid size={16} /></button>
                <button type="button" aria-pressed={view === 'list'} aria-label="Dạng danh sách" title="Dạng danh sách" onClick={() => chooseView('list')}><Icons.List size={16} /></button>
            </div>
        </div>
        <p className="explore-count" role="status">{data && `${data.total.toLocaleString('vi-VN')} truyện`}
            {filtered && <button type="button" className="text-action" onClick={() => setParams({})}>Bỏ lọc</button>}</p>
        {error ? <PageError message={error} onRetry={() => void reload(true)} /> : !data ? <PageLoading />
            : !data.novels.length ? <div className="empty-page"><h2>Không có truyện nào khớp</h2><p>Thử bỏ bớt điều kiện lọc hoặc tìm bằng từ khác.</p></div>
            : view === 'grid' ? <div className="novel-grid">{data.novels.map(novel => <NovelCard key={novel.id} novel={novel} />)}</div>
            : <div className="novel-list">{data.novels.map(novel => <NovelRow key={novel.id} novel={novel} />)}</div>}
        {data && pages > 1 && <Pagination page={Math.min(page, pages)} pages={pages} onChange={goToPage} />}
    </div>;
}
