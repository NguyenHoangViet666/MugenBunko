import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { api, errorMessage } from '../api/client';
import { authPath, paths } from '../app/paths';
import { useFeedback } from '../state/feedback';
import { themeNames, usePreferences } from '../state/preferences';
import { useReading } from '../state/reading';
import { useSession } from '../state/session';
import { getLastReading } from '../utils/lastReading';
import { calculateUserLevel } from '../utils/levelHelper';
import { Avatar } from './Avatar';
import BunkoCover from './BunkoCover';
import { Icons } from './Icons';

export default function Header({ menuOpen, onOpenMenu }: { menuOpen: boolean; onOpenMenu: () => void }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [params, setParams] = useSearchParams();
    const { user: currentUser, updateUser, logout } = useSession();
    const { theme, cycleTheme } = usePreferences();
    const { showToast } = useFeedback();
    const { novels, sync } = useReading();
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    // Ở trang Khám phá, ô tìm kiếm và địa chỉ luôn khớp nhau; ở trang khác chỉ tìm khi bấm Enter.
    const exploring = location.pathname === paths.explore();
    const [searchText, setSearchText] = useState('');
    const query = exploring ? params.get('q') || '' : null;
    useEffect(() => { if (query !== null) setSearchText(query); }, [query]);
    const search = (text: string) => {
        setSearchText(text);
        if (!exploring) return;
        setParams(current => {
            const next = new URLSearchParams(current);
            if (text) next.set('q', text); else next.delete('q');
            next.delete('page');
            return next;
        }, { replace: true });
    };
    const searchRef = useRef<HTMLInputElement>(null);
    const lastReading = useMemo(() => getLastReading(novels, currentUser?.username), [novels, currentUser?.username, sync.revision]);
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' || menuOpen) return;
            const target = event.target instanceof HTMLElement ? event.target : null;
            if (target?.closest('[contenteditable="true"], textarea, [role="dialog"]') ||
                (target?.closest('input') && target !== searchRef.current)) return;
            event.preventDefault(); searchRef.current?.focus(); searchRef.current?.select();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [menuOpen]);
    useEffect(() => {
        if (!notificationsOpen) return;
        const onPointer = (event: MouseEvent) => {
            if (!(event.target as HTMLElement).closest('.notif-bell-container')) setNotificationsOpen(false);
        };
        const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setNotificationsOpen(false); };
        document.addEventListener('mousedown', onPointer);
        document.addEventListener('keydown', onKey);
        return () => { document.removeEventListener('mousedown', onPointer); document.removeEventListener('keydown', onKey); };
    }, [notificationsOpen]);
    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        if (!exploring) void navigate(paths.explore({ q: searchText }));
    };
    const readAll = async () => {
        if (!currentUser) return;
        try {
            await api('/auth/notifications/read-all', { method: 'POST', body: {} });
            updateUser({ ...currentUser, notifications: currentUser.notifications.map(item => ({ ...item, read: true })) });
            showToast('Đã đánh dấu đọc tất cả thông báo.');
        } catch (error) { showToast(errorMessage(error)); }
    };
    const unread = currentUser?.notifications.filter(item => !item.read).length || 0;
    const here = location.pathname + location.search;
    const level = currentUser && calculateUserLevel(currentUser.xp);

    return (
        <header className={`app-header${lastReading ? ' has-resume' : ''}`}>
             <div className="header-container">
                <div className="header-left">
                    <button type="button" className="icon-btn category-burger-btn" onClick={onOpenMenu} title="Menu điều hướng" aria-label="Mở menu điều hướng" aria-expanded={menuOpen} aria-controls="site-navigation-drawer">
                        <Icons.Menu size={22} />
                    </button>
                    
                    <Link className="header-logo" to={paths.home} aria-label="MugenBunko, trang chủ">
                        <span className="kanji">無限文庫</span>
                        <span className="alphabet">MugenBunko</span>
                    </Link>
                </div>
                
                <div className="header-search">
                    <form className="search-box" role="search" aria-label="Tìm trong thư viện" onSubmit={submitSearch}>
                        <button type="submit" aria-label="Tìm kiếm"><Icons.Search size={17} /></button>
                        <input ref={searchRef} type="text" aria-label="Tìm truyện, tác giả hoặc thẻ" placeholder="Tìm truyện, tác giả, thẻ" value={searchText} onChange={event => search(event.target.value)} />
                        {searchText && <button type="button" className="header-search-clear" aria-label="Xóa nội dung tìm kiếm" onClick={() => { search(''); searchRef.current?.focus(); }}><Icons.X size={16} /></button>}
                        <kbd className="header-search-shortcut" aria-hidden="true">{navigator.platform.includes('Mac') ? '⌘ K' : 'Ctrl K'}</kbd>
                    </form>
                </div>

                {lastReading && <Link className="header-resume" to={paths.reader(lastReading.novel.id, lastReading.chapterIndex)}
                    aria-label={`Đọc tiếp ${lastReading.novel.title}, ${lastReading.chapter.title}`} title={lastReading.chapter.title}>
                    <BunkoCover novel={lastReading.novel} alt="" />
                    <span className="header-resume-copy"><small>Đọc tiếp<span> chương {lastReading.chapterIndex + 1}</span></small><strong>{lastReading.novel.title}</strong></span>
                </Link>}

                <div className="header-actions">
                    <button type="button" className="icon-btn theme-toggle-btn" aria-label="Đổi giao diện" title={`Giao diện: ${themeNames[theme]}. Bấm để đổi`} onClick={cycleTheme}>
                        {theme === 'washi' ? <Icons.Sun size={20} /> : theme === 'sepia' ? <Icons.Book size={20} /> : <Icons.Moon size={20} />}
                    </button>
                    {currentUser ? (
                        <>
                            <Link className="user-level-badge" to={paths.profile} title="Xem trang cá nhân" aria-label="Xem trang cá nhân">
                                <div className={`avatar-frame level-${level!.className}`}>
                                    <Avatar seed={currentUser.avatarSeed} name={currentUser.displayname} size={34} />
                                </div>
                                <div className="level-tooltip">
                                    <strong>{currentUser.displayname}</strong>
                                    <span>Cấp bậc: {level!.tierName}</span>
                                    <span>{level!.nextTierXpNeeded > 0 ? `${level!.currentXpInTier} / ${level!.nextTierXpNeeded} XP` : 'Đã ở cấp cao nhất'}</span>
                                </div>
                            </Link>

                            <div className="notif-bell-container">
                                <button type="button" className="icon-btn" aria-label={unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'} aria-expanded={notificationsOpen} aria-controls="header-notifications" onClick={() => setNotificationsOpen(open => !open)}>
                                    <Icons.Bell size={20} />
                                    {unread > 0 && <span className="badge">{unread}</span>}
                                </button>
                                {notificationsOpen && (
                                    <div className="dropdown-menu" id="header-notifications">
                                        <div className="dropdown-header">
                                            <h3>Thông báo mới</h3>
                                            <button type="button" className="text-link-btn" disabled={!unread} onClick={() => void readAll()}>Đọc tất cả</button>
                                        </div>
                                        {currentUser.notifications.length ? <ul className="notif-list">
                                            {currentUser.notifications.map(item => <li key={item.id} className={`notif-item ${item.read ? 'read' : 'unread'}`}>
                                                <div className="notif-text">{item.text}</div>
                                                <span className="notif-time">{item.date}</span>
                                            </li>)}
                                        </ul> : <p className="notif-empty">Chưa có thông báo nào.</p>}
                                    </div>
                                )}
                            </div>

                            <button type="button" className="icon-btn" onClick={() => void logout()} title="Đăng xuất" aria-label="Đăng xuất">
                                <Icons.LogOut size={20} />
                            </button>
                        </>
                    ) : (
                        <div className="guest-buttons-wrapper">
                            <Link className="text-link-btn" to={authPath('register', here)}>Đăng ký</Link>
                            <Link className="outline-btn small" to={authPath('login', here)}>Đăng nhập</Link>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
