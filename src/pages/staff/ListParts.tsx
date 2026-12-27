import type { ReactNode } from 'react';
import { Icons } from '../../components/Icons';
import { PAGE_SIZE } from './useListView';
import type { ListView } from './useListView';

const number = (value: number) => value.toLocaleString('vi-VN');

export function ListToolbar({ view, label, placeholder, filter }: {
    view: ListView; label: string; placeholder: string; filter?: { label: string; name: string; options: ReadonlyArray<readonly [string, string]> };
}) {
    return <div className="admin-toolbar">
        <label className="admin-search"><Icons.Search size={17} />
            <input type="search" aria-label={`Tìm ${label}`} placeholder={placeholder} value={view.query} onChange={event => view.search(event.target.value)} /></label>
        {filter && <label className="admin-filter"><span>{filter.label}</span>
            <select aria-label={filter.name} value={view.choice} onChange={event => view.choose(event.target.value)}>
                {filter.options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>}
    </div>;
}

/** Cuối danh sách: chia trang nếu có kết quả, lời hướng dẫn nếu trống. */
export function ListEnd({ view, label, ready, empty }: { view: ListView; label: string; ready: boolean; empty: { title: string; description: string } }) {
    if (view.total) return <ListPagination view={view} label={label} />;
    if (!ready) return null;
    return view.filtered
        ? <EmptyList title={`Không tìm thấy ${label}`} description="Thử tên khác hoặc bỏ bộ lọc đang chọn." onReset={view.reset} />
        : <EmptyList {...empty} />;
}

function ListPagination({ view, label }: { view: ListView; label: string }) {
    const { page, total, setPage } = view;
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    return <nav className="admin-pagination" aria-label={`Phân trang ${label}`}>
        <span>{number((page - 1) * PAGE_SIZE + 1)}–{number(Math.min(page * PAGE_SIZE, total))} / {number(total)}</span>
        <div>
            <button type="button" className="outline-btn small" disabled={page <= 1} aria-label={`Trang trước ${label}`} onClick={() => setPage(page - 1)}><Icons.ChevronLeft /></button>
            <span>Trang {page} / {pages}</span>
            <button type="button" className="outline-btn small" disabled={page >= pages} aria-label={`Trang sau ${label}`} onClick={() => setPage(page + 1)}><Icons.ChevronRight /></button>
        </div>
    </nav>;
}

export function EmptyList({ title, description, onReset }: { title: string; description: string; onReset?: () => void }) {
    return <div className="admin-empty">
        <h3>{title}</h3><p>{description}</p>
        {onReset && <button type="button" className="outline-btn small" onClick={onReset}>Xóa bộ lọc</button>}
    </div>;
}

export function SectionHeading({ title, note, divider, children }: { title: string; note?: string; divider?: boolean; children?: ReactNode }) {
    return <div className={`admin-section-heading ${divider ? 'admin-section-divider' : ''}`}><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{children}</div>;
}

export function Metrics({ items, ready }: { items: Array<[string, number]>; ready: boolean }) {
    return <dl className="admin-metrics">{items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{ready ? number(value) : '—'}</dd></div>)}</dl>;
}

export function MemberName({ name, detail, note }: { name: string; detail: string; note?: string }) {
    return <div className="admin-user-name"><span className="admin-avatar" aria-hidden="true">{name.charAt(0).toLocaleUpperCase('vi')}</span>
        <div><strong>{name}{note && <span className="admin-you">{note}</span>}</strong><small>{detail}</small></div></div>;
}
