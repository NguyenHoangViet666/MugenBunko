import { Icons } from '../../components/Icons';

/** Trang đầu, trang cuối và các trang quanh trang đang xem; chỗ bị lược là null. */
function visiblePages(page: number, pages: number): Array<number | null> {
    const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter(item => item >= 1 && item <= pages).sort((a, b) => a - b);
    return shown.flatMap((item, index) => index && item - shown[index - 1] > 1 ? [null, item] : [item]);
}

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
    return <nav className="pagination" aria-label="Phân trang">
        <button type="button" disabled={page <= 1} aria-label="Trang trước" onClick={() => onChange(page - 1)}><Icons.ChevronLeft /></button>
        {visiblePages(page, pages).map((item, index) => item === null ? <span key={`gap-${index}`} aria-hidden="true">…</span>
            : <button type="button" key={item} aria-current={item === page ? 'page' : undefined} aria-label={`Trang ${item}`} onClick={() => onChange(item)}>{item}</button>)}
        <button type="button" disabled={page >= pages} aria-label="Trang sau" onClick={() => onChange(page + 1)}><Icons.ChevronRight /></button>
    </nav>;
}
