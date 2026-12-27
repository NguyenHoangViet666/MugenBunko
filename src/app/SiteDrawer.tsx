import { Link, NavLink, useLocation, useSearchParams } from 'react-router';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { useGenres } from '../state/genres';
import { useSession } from '../state/session';
import { paths } from './paths';

const itemClass = ({ isActive }: { isActive: boolean }) => `drawer-opt-btn ${isActive ? 'active' : ''}`;

/** Menu trượt từ cạnh trái, mở bằng nút ba gạch trên đầu trang. */
export function SiteDrawer({ onClose }: { onClose: () => void }) {
    const { user, hasRole } = useSession();
    const { genres } = useGenres();
    const { pathname } = useLocation();
    const [params] = useSearchParams();
    const ref = useDialogFocus(true);
    const genre = pathname === paths.explore() ? params.get('genre') || 'Tất cả' : null;
    const link = (to: string, label: string) => <NavLink end to={to} className={itemClass} onClick={onClose}>{label}</NavLink>;

    return <div className="category-drawer-overlay" onClick={onClose}>
        <section ref={ref} id="site-navigation-drawer" className="category-drawer" role="dialog" aria-modal="true" aria-labelledby="site-navigation-title"
            onClick={event => event.stopPropagation()} onKeyDown={event => { if (event.key === 'Escape') onClose(); }}>
            <div className="drawer-header">
                <h3 id="site-navigation-title">Thư viện MugenBunko</h3>
                <button type="button" className="close-btn" aria-label="Đóng menu điều hướng" onClick={onClose}>&times;</button>
            </div>
            <div className="drawer-body">
                <nav className="drawer-section" aria-label="Điều hướng chính">
                    <h4>Điều hướng</h4>
                    <div className="drawer-options">
                        {link(paths.home, 'Trang chủ')}
                        {link(paths.explore(), 'Khám phá truyện')}
                        {link(paths.library, 'Tủ sách cá nhân')}
                        {link(paths.forum, 'Diễn đàn thảo luận')}
                        {link(paths.elections, 'Bầu chọn mod')}
                        {link(paths.about, 'Về MugenBunko')}
                    </div>
                </nav>
                {user && <nav className="drawer-section" aria-label="Bàn làm việc">
                    <h4>Bàn làm việc</h4>
                    <div className="drawer-options">
                        {link(paths.studio, 'Studio sáng tác')}
                        {hasRole('moderator', 'admin') && link(paths.moderation, 'Bảng kiểm duyệt')}
                        {hasRole('admin') && link(paths.admin, 'Trang quản trị')}
                        {hasRole('admin') && link(paths.manageRules, 'Sửa đổi quy định')}
                    </div>
                </nav>}
                <nav className="drawer-section" aria-label="Thể loại">
                    <h4>Thể loại</h4>
                    <div className="drawer-options">
                        {['Tất cả', ...genres].map(name => <Link key={name} to={paths.explore({ genre: name })} onClick={onClose} aria-current={genre === name ? 'page' : undefined}
                            className={`drawer-opt-btn ${genre === name ? 'active' : ''}`}>{name === 'Tất cả' ? 'Tất cả thể loại' : name}</Link>)}
                    </div>
                </nav>
            </div>
        </section>
    </div>;
}
