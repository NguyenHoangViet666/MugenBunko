import { Link } from 'react-router';
import { usePageTitle } from '../app/pageTitle';
import { paths } from '../app/paths';

export default function NotFound() {
    usePageTitle('Không có trang này');
    return <div className="empty-page">
        <h1>Không có trang này</h1>
        <p>Địa chỉ có thể bị gõ sai, hoặc trang đã được chuyển đi.</p>
        <Link className="primary-btn" to={paths.explore()}>Tìm truyện khác</Link>
    </div>;
}
