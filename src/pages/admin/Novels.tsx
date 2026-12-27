import { Link } from 'react-router';
import { api } from '../../api/client';
import { paths } from '../../app/paths';
import BunkoCover from '../../components/BunkoCover';
import { useFeedback } from '../../state/feedback';
import type { Novel } from '../../types';
import { authorName, averageStars, novelStatus } from '../../utils/novelSummary';
import { ListEnd, ListToolbar } from '../staff/ListParts';
import { useListView } from '../staff/useListView';
import type { Staff } from '../staff/useStaff';

const filters = [['all', 'Tất cả trạng thái'], ['open', 'Đang tiến hành'], ['completed', 'Hoàn thành'], ['paused', 'Tạm ngưng'], ['suspended', 'Đã khóa']] as const;
const matches = (novel: Novel, choice: string) => choice === 'open' ? !['completed', 'paused', 'suspended'].includes(novel.status) : novel.status === choice;

export function Novels({ staff }: { staff: Staff }) {
    const { confirm } = useFeedback();
    const view = useListView<Novel>(staff.novels, novel => `${novel.title} ${authorName(novel)}`, matches);
    const toggle = async (novel: Novel) => {
        const locking = novel.status !== 'suspended';
        if (locking && !await confirm(`Khóa “${novel.title}”? Truyện sẽ biến mất khỏi thư viện cho tới khi bạn mở lại.`)) return;
        await staff.run('Đang cập nhật tác phẩm', locking ? 'Đã khóa tác phẩm.' : 'Đã mở lại tác phẩm.',
            () => api(`/admin/novels/${novel.id}/status`, { method: 'POST', body: { status: locking ? 'suspended' : 'active' }, fallback: 'Không thể đổi trạng thái tác phẩm.' }));
    };
    return <>
        <ListToolbar view={view} label="tác phẩm" placeholder="Tìm tác phẩm hoặc tác giả" filter={{ label: 'Trạng thái', name: 'Lọc trạng thái tác phẩm', options: filters }} />
        {view.total > 0 && <table className="admin-table admin-novels-table">
            <caption className="sr-only">Danh sách tác phẩm</caption>
            <thead><tr><th scope="col">Tác phẩm</th><th scope="col">Trạng thái</th><th scope="col">Nội dung</th><th scope="col">Lượt đọc</th><th scope="col"><span className="sr-only">Thao tác</span></th></tr></thead>
            <tbody>{view.visible.map(novel => <tr key={novel.id}>
                <td><div className="admin-novel-name"><BunkoCover novel={novel} alt="" loading="lazy" /><div><strong>{novel.title}</strong><small>{authorName(novel)}</small></div></div></td>
                <td><span className={`admin-status ${novel.status === 'suspended' ? 'is-attention' : ''}`}>{novelStatus(novel)}</span></td>
                <td>{novel.type === 'oneshot' ? 'Truyện ngắn' : `${novel.chapters?.length || 0} chương`}<small>{averageStars(novel) === 'N/A' ? 'Chưa có đánh giá' : `${averageStars(novel)} sao`}</small></td>
                <td>{Number(novel.reads || 0).toLocaleString('vi-VN')}</td>
                <td><div className="admin-row-actions"><Link className="outline-btn small" to={paths.novel(novel.id)}>Xem<span className="sr-only"> {novel.title}</span></Link>
                    <button type="button" className="outline-btn small" disabled={staff.locked} onClick={() => void toggle(novel)}>{novel.status === 'suspended' ? 'Mở lại' : 'Khóa'}<span className="sr-only"> {novel.title}</span></button></div></td>
            </tr>)}</tbody>
        </table>}
        <ListEnd view={view} label="tác phẩm" ready={staff.ready} empty={{ title: 'Thư viện chưa có tác phẩm', description: 'Truyện được tạo trong Studio sẽ xuất hiện tại đây.' }} />
    </>;
}
