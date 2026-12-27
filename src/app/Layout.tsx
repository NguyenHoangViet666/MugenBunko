import { Suspense, useCallback, useEffect, useState } from 'react';
import { Link, Outlet, matchPath, useLocation } from 'react-router';
import ChatWidget from '../components/chat/ChatWidget';
import ErrorBoundary from '../components/ErrorBoundary';
import Footer from '../components/Footer';
import Header from '../components/Header';
import { Icons } from '../components/Icons';
import { PageLoading } from '../components/LoadState';
import { releaseStartup } from '../startup';
import { useSession } from '../state/session';
import { PageTitleContext } from './pageTitle';
import { paths } from './paths';
import { SiteDrawer } from './SiteDrawer';

const sections: Record<string, string> = {
    library: 'Tủ sách cá nhân', studio: 'Studio tác giả', explore: 'Khám phá', forum: 'Diễn đàn', elections: 'Bầu chọn mod', about: 'Về MugenBunko',
    rules: 'Quy định cộng đồng', 'manage-rules': 'Quản lý quy định', 'mod-dashboard': 'Bảng kiểm duyệt', 'admin-dashboard': 'Trang quản trị',
    profile: 'Hồ sơ', novel: 'Chi tiết tác phẩm', event: 'Sự kiện', collection: 'Bộ sưu tập',
};
const siteName = 'MugenBunko';

export function Layout() {
    const { pathname } = useLocation();
    const { user } = useSession();
    const [menuOpen, setMenuOpen] = useState(false);
    const [ownTitle, setOwnTitle] = useState('');
    const section = pathname.split('/')[1];
    const reading = Boolean(matchPath('/novel/:id/reader/:chapter', pathname));
    const staff = section === 'mod-dashboard' || section === 'admin-dashboard';
    const title = ownTitle || sections[section] || '';

    useEffect(() => { document.title = title ? `${title} · ${siteName}` : `${siteName} · Thư viện light novel`; }, [title]);
    // Khung trang đã hiện; màn mở đầu rời đi khi không còn phần nào đang tải.
    useEffect(releaseStartup, []);
    const closeMenu = useCallback(() => setMenuOpen(false), []);

    return <PageTitleContext.Provider value={setOwnTitle}>
        {menuOpen && <SiteDrawer onClose={closeMenu} />}
        {!reading && <Header menuOpen={menuOpen} onOpenMenu={() => setMenuOpen(true)} />}
        {!reading && title && <nav className="top-meta-bar" aria-label="Vị trí trong trang">
            <div className="container breadcrumbs">
                <Link to={paths.home} className="breadcrumb-item link">Thư viện</Link>
                <span className="breadcrumb-item active" aria-current="page">{title}</span>
            </div>
        </nav>}
        <main className={`app-content-container ${reading ? 'reader-content-container' : staff ? 'container staff-content' : 'container'}`}>
            <ErrorBoundary key={section}>
                <Suspense fallback={<PageLoading reader={reading} />}><Outlet /></Suspense>
            </ErrorBoundary>
        </main>
        {!reading && <Footer />}
        {user && !reading && <ChatWidget key={user.id} currentUser={user} />}
        {!reading && <BackToTop raised={Boolean(user)} />}
    </PageTitleContext.Provider>;
}

function BackToTop({ raised }: { raised: boolean }) {
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const onScroll = () => setVisible(window.scrollY > 380);
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);
    if (!visible) return null;
    return <button type="button" className={`back-to-top-btn ${raised ? 'above-chat' : ''}`} title="Cuộn lên đầu trang" aria-label="Cuộn lên đầu trang"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><Icons.ArrowUp size={18} /></button>;
}
