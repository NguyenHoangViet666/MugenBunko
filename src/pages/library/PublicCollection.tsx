import { useParams } from 'react-router';
import { usePageTitle } from '../../app/pageTitle';
import BunkoCover from '../../components/BunkoCover';
import { PageError, PageLoading } from '../../components/LoadState';
import { NovelShelfCard } from '../../components/NovelShelfCard';
import { useRemote } from '../../hooks/useRemote';
import type { Novel } from '../../types';
import { hasUploadedCover } from '../../utils/bunkoCover';

interface SharedCollection { name: string; description: string; ownerName: string; cover?: string; novels: Novel[] }

export default function PublicCollection() {
    const { shareId } = useParams();
    const { data: collection, error, reload } = useRemote<SharedCollection>(`/library/public/${encodeURIComponent(shareId || '')}`, { fallback: 'Không thể tải kệ sách này.' });
    usePageTitle(collection?.name);
    if (error) return <PageError message={error} onRetry={() => void reload(true)} />;
    if (!collection) return <PageLoading />;
    const first = collection.novels[0];
    return <div className="page-view public-collection">
        <header className="library-hero">
            <div><h1>{collection.name}</h1><p className="muted">Kệ sách của {collection.ownerName}, {collection.novels.length} truyện</p>{collection.description && <p>{collection.description}</p>}</div>
            {hasUploadedCover(collection.cover) ? <img className="collection-hero-cover" src={collection.cover} alt="" /> : first && <BunkoCover novel={first} className="collection-hero-cover" alt="" />}
        </header>
        <div className="shelf-card-grid">{collection.novels.map(novel => <NovelShelfCard key={novel.id} novel={novel} />)}</div>
        {!collection.novels.length && <p className="collection-empty">Kệ sách này chưa có truyện nào được xuất bản.</p>}
    </div>;
}
