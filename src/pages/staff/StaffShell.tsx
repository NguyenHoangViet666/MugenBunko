import { useRef, useState } from 'react';
import type { ComponentType, KeyboardEvent, ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Icons } from '../../components/Icons';
import type { Staff } from './useStaff';
import '../../styles/admin.css';

export interface StaffTab {
    id: string; label: string; description: string; icon: ComponentType<{ size?: number }>;
    /** Số việc đang chờ, hiện cạnh tên mục. */
    waiting?: number;
    content: ReactNode;
}
interface ShellProps { kind: 'admin' | 'mod'; name: string; tabs: StaffTab[]; links: Array<{ to: string; label: string }>; staff: Staff }

const narrow = () => window.matchMedia('(max-width: 760px)').matches;

/** Khung trang quản trị và kiểm duyệt. Mục đang mở nằm trên địa chỉ (?tab=) nên quay lại vẫn đúng chỗ. */
export function StaffShell({ kind, name, tabs, links, staff }: ShellProps) {
    const [active, open] = useStaffTab();
    const [menuOpen, setMenuOpen] = useState(false);
    const buttons = useRef(new Map<string, HTMLButtonElement>());
    const toggle = useRef<HTMLButtonElement>(null);
    const selected = tabs.find(tab => tab.id === active) || tabs[0];
    const select = (id: string) => {
        open(id);
        setMenuOpen(false);
        if (narrow()) toggle.current?.focus(); else buttons.current.get(id)?.focus();
    };
    const onKeyDown = (event: KeyboardEvent, index: number) => {
        const last = tabs.length - 1;
        const next = { ArrowDown: index === last ? 0 : index + 1, ArrowUp: index ? index - 1 : last, Home: 0, End: last }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        open(tabs[next].id);
        buttons.current.get(tabs[next].id)?.focus();
    };

    return <div className={`admin-workspace ${kind}-workspace`}>
        <aside className="admin-sidebar" aria-label={name}>
            <button ref={toggle} type="button" className="admin-menu-toggle" aria-expanded={menuOpen} aria-controls={`${kind}-navigation`} onClick={() => setMenuOpen(!menuOpen)}>
                <span><Icons.List size={18} />{selected.label}</span><span>{menuOpen ? 'Thu gọn' : 'Đổi mục'}</span></button>
            <div id={`${kind}-navigation`} className={`admin-navigation ${menuOpen ? 'is-open' : ''}`}>
                <p className="admin-nav-title">{name}</p>
                <div role="tablist" aria-label={name} aria-orientation="vertical">{tabs.map((tab, index) => <button key={tab.id} id={`${kind}-tab-${tab.id}`} type="button" role="tab"
                    ref={element => { if (element) buttons.current.set(tab.id, element); else buttons.current.delete(tab.id); }}
                    className={`admin-nav-item ${tab === selected ? 'is-active' : ''}`} aria-selected={tab === selected} aria-controls={`${kind}-panel-${tab.id}`} tabIndex={tab === selected ? 0 : -1}
                    onClick={() => select(tab.id)} onKeyDown={event => onKeyDown(event, index)}>
                    <span aria-hidden="true"><tab.icon size={18} /></span><span>{tab.label}</span>
                    {Boolean(tab.waiting) && <span className="admin-nav-count" aria-label={`${tab.waiting} mục chờ xử lý`}>{tab.waiting}</span>}
                </button>)}</div>
                {links.length > 0 && <div className="admin-sidebar-links">{links.map(link => <Link key={link.to} to={link.to}><span>{link.label}</span><Icons.ChevronRight size={14} /></Link>)}</div>}
            </div>
        </aside>
        <div className="admin-main">
            <header className="admin-page-heading">
                <div><h1>{selected.label}</h1><p>{selected.description}</p></div>
                <button type="button" className="outline-btn small admin-refresh" disabled={staff.loading || Boolean(staff.busy)} onClick={() => void staff.reload()}>
                    <Icons.RefreshCw size={15} /> {staff.loading ? 'Đang tải…' : 'Làm mới'}</button>
            </header>
            {staff.error && <div className="admin-notice" role="alert"><Icons.AlertCircle size={19} /><p>{staff.error}</p>
                <button type="button" className="text-action" disabled={staff.loading} onClick={() => void staff.reload()}>Thử lại</button></div>}
            {(staff.busy || staff.loading) && <p className="admin-operation" role="status">{staff.busy || 'Đang tải dữ liệu'}…</p>}
            <div aria-busy={staff.loading}>{tabs.map(tab => <section key={tab.id} id={`${kind}-panel-${tab.id}`} role="tabpanel" aria-labelledby={`${kind}-tab-${tab.id}`} hidden={tab !== selected} tabIndex={0}>{tab.content}</section>)}</div>
        </div>
    </div>;
}

export function useStaffTab(): [string, (id: string) => void] {
    const [params, setParams] = useSearchParams();
    return [params.get('tab') || 'overview', id => setParams(id === 'overview' ? {} : { tab: id }, { replace: true })];
}

/** Trả con trỏ bàn phím về mục đang mở sau khi đóng phần xem trước. */
export function focusActiveTab(kind: 'admin' | 'mod') {
    const target = narrow() ? `.${kind}-workspace .admin-menu-toggle` : `.${kind}-workspace [role="tab"][aria-selected="true"]`;
    document.querySelector<HTMLElement>(target)?.focus();
}
