import { useEffect, useRef } from 'react';
import { matchPath, useLocation, useNavigate } from 'react-router';
import { pathFromLegacyHash } from './paths';

/** Sang trang mới thì về đầu trang, và chuyển link kiểu cũ (/#/...) sang đường dẫn thật. */
export function ScrollManager() {
    const { pathname, search } = useLocation();
    const navigate = useNavigate();
    // Mỗi bài diễn đàn là một trang riêng dù chung đường dẫn /forum.
    const page = `${pathname}#${new URLSearchParams(search).get('post') || ''}`;
    const previous = useRef(page);
    useEffect(() => {
        const before = window.history.scrollRestoration;
        window.history.scrollRestoration = 'manual';
        const onHashChange = () => {
            const target = pathFromLegacyHash(window.location.hash);
            if (target) void navigate(target, { replace: true });
        };
        window.addEventListener('hashchange', onHashChange);
        return () => { window.removeEventListener('hashchange', onHashChange); window.history.scrollRestoration = before; };
    }, [navigate]);
    useEffect(() => {
        if (previous.current === page) return;
        previous.current = page;
        // Trang đọc và link tới một điều trong nội quy tự khôi phục đúng vị trí của mình.
        if (matchPath('/novel/:id/reader/:chapter', pathname) || (pathname === '/rules' && search.includes('section='))) return;
        const frame = requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
        return () => cancelAnimationFrame(frame);
    }, [page, pathname, search]);
    return null;
}
