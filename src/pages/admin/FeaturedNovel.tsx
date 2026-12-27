import { Link } from 'react-router';
import { api } from '../../api/client';
import { paths } from '../../app/paths';
import BunkoCover from '../../components/BunkoCover';
import { useRemote } from '../../hooks/useRemote';
import { authorName } from '../../utils/novelSummary';
import { clearCache } from '../../utils/sessionCache';
import { EmptyList } from '../staff/ListParts';
import type { Staff } from '../staff/useStaff';

export function FeaturedNovel({ staff }: { staff: Staff }) {
    const { data, reload } = useRemote<{ novelId: number | null }>('/admin/featured');
    const readable = staff.novels.filter(novel => novel.status !== 'suspended' && novel.chapters?.some(chapter => chapter.status === 'published'));
    const featured = staff.novels.find(novel => novel.id === data?.novelId);
    const choose = (novelId: number | null) => staff.run('Đang cập nhật trang chủ', novelId ? 'Đã đưa truyện lên đầu trang chủ.' : 'Trang chủ quay về truyện được đọc nhiều nhất.', async () => {
        await api('/admin/featured', { method: 'PUT', body: { novelId }, fallback: 'Không thể ghim truyện.' });
        clearCache('novels');
        await reload(true);
    });
    return <>
        <div className="admin-form">
            <label>Truyện đứng đầu kệ đề cử
                <select id="admin-featured-novel" value={data?.novelId || ''} disabled={staff.locked || !data} onChange={event => void choose(Number(event.target.value) || null)}>
                    <option value="">Tự động: truyện được đọc nhiều nhất</option>
                    {readable.map(novel => <option key={novel.id} value={novel.id}>{novel.title}</option>)}
                </select></label>
            <p className="admin-form-help">Mọi độc giả đều thấy thay đổi này. Chỉ truyện đã có chương xuất bản mới ghim được.</p>
        </div>
        {featured ? <div className="admin-featured-preview"><BunkoCover novel={featured} alt={`Bìa ${featured.title}`} />
            <div><h2>{featured.title}</h2><p>{authorName(featured)}</p><Link className="outline-btn small" to={paths.novel(featured.id)}>Xem tác phẩm</Link></div></div>
            : data && <EmptyList title="Chưa ghim truyện nào" description="Kệ đề cử đang xếp theo lượt đọc." />}
    </>;
}
