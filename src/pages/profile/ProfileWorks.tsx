import { Link } from 'react-router';
import { paths } from '../../app/paths';
import { PageError, PageLoading } from '../../components/LoadState';
import { NovelCard } from '../../components/NovelCard';
import { useNovelList } from '../../hooks/useNovel';
import type { User } from '../../types';

export function ProfileWorks({ profile, own }: { profile: User; own: boolean }) {
    const { novels, loading, error, reload } = useNovelList({ author: profile.username });
    if (error) return <PageError message={error} onRetry={() => void reload(true)} />;
    if (loading) return <PageLoading />;
    if (novels.length) return <div className="novel-grid">{novels.map(novel => <NovelCard key={novel.id} novel={novel} />)}</div>;
    return <div className="empty-page">
        <h2>Chưa có tác phẩm nào</h2>
        {own && (profile.roles.includes('author') ? <><p>Truyện bạn đăng sẽ hiện ở đây.</p><Link className="primary-btn" to={paths.studio}>Mở Studio để viết</Link></>
            : <p>Khi được duyệt làm tác giả, truyện bạn đăng sẽ hiện ở đây.</p>)}
    </div>;
}
