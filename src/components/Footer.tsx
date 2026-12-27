import { Link } from 'react-router';
import { authPath, paths } from '../app/paths';
import { useSession } from '../state/session';

export default function Footer() {
    const { user, hasRole } = useSession();
    return <footer className="app-footer">
        <div className="container footer-grid">
            <div className="footer-info">
                <span className="footer-logo">無限文庫 MUGENBUNKO</span>
                <p>Nơi đọc và viết light novel tiếng Việt.</p>
            </div>
            <div className="footer-links">
                <h4>Khám phá</h4>
                <ul>
                    <li><Link to={paths.explore()}>Thư viện truyện</Link></li>
                    <li><Link to={paths.forum}>Diễn đàn</Link></li>
                    <li><Link to={paths.about}>Về MugenBunko</Link></li>
                </ul>
            </div>
            <div className="footer-links">
                <h4>Dành cho tác giả</h4>
                <ul>
                    <li>{hasRole('author') ? <Link to={paths.studio}>Bàn làm việc Studio</Link>
                        : <Link to={user ? paths.profile : authPath('login', paths.profile)}>Đăng ký viết truyện</Link>}</li>
                </ul>
            </div>
            <div className="footer-links">
                <h4>Điều khoản</h4>
                <ul><li><Link to={paths.rules}>Quy định cộng đồng</Link></li></ul>
            </div>
        </div>
        <div className="footer-bottom"><p>&copy; {new Date().getFullYear()} MugenBunko</p></div>
    </footer>;
}
