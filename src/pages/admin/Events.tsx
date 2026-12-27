import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import { api } from '../../api/client';
import { paths } from '../../app/paths';
import { Icons } from '../../components/Icons';
import { useFeedback } from '../../state/feedback';
import type { SystemEvent } from '../../types';
import { EmptyList, SectionHeading } from '../staff/ListParts';
import type { Staff } from '../staff/useStaff';

const statusNames: Record<SystemEvent['status'], string> = { active: 'Đang hiển thị', published: 'Đã phát hành', draft: 'Bản nháp', archived: 'Lưu trữ' };
const blank = { title: '', description: '', content: '' };

export function Events({ staff, events, reload }: { staff: Staff; events: SystemEvent[]; reload: (fresh?: boolean) => Promise<void> }) {
    const { confirm } = useFeedback();
    const [form, setForm] = useState(blank);
    const showing = events.find(event => event.status === 'active');
    const change = async (label: string, done: string, action: () => Promise<unknown>) => staff.run(label, done, async () => { await action(); await reload(true); });
    const setStatus = (event: SystemEvent, status: 'active' | 'draft') => api(`/events/${event.id}`, { method: 'PUT', body: { title: event.title, description: event.description, content: event.content, status }, fallback: 'Không thể cập nhật sự kiện.' });
    const save = async (submit: FormEvent) => {
        submit.preventDefault();
        if (await change('Đang lưu bản nháp', 'Đã lưu bản nháp sự kiện.', () => api('/events', { method: 'POST', body: { ...form, status: 'draft' }, fallback: 'Không thể lưu bản nháp.' }))) setForm(blank);
    };
    const remove = async (event: SystemEvent) => {
        if (await confirm(`Xóa sự kiện “${event.title}”? Nội dung sẽ bị xóa vĩnh viễn.`)) await change('Đang xóa sự kiện', 'Đã xóa sự kiện.', () => api(`/events/${event.id}`, { method: 'DELETE', fallback: 'Không thể xóa sự kiện.' }));
    };
    const field = (name: keyof typeof blank) => ({ id: `admin-event-${name}`, value: form[name], onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }) });

    return <>
        {showing && <div className="admin-live-event"><Icons.Bell size={19} /><div><span className="admin-muted">Đang hiển thị trên trang chủ</span><strong>{showing.title}</strong></div>
            <button type="button" className="outline-btn small" disabled={staff.locked} onClick={() => void change('Đang dừng sự kiện', 'Đã dừng hiển thị sự kiện.', () => setStatus(showing, 'draft'))}>Dừng hiển thị</button></div>}
        <SectionHeading title="Soạn sự kiện" note="Bản nháp chưa hiện cho độc giả. Phát một sự kiện mới sẽ thay sự kiện đang hiển thị." />
        <form className="admin-form" onSubmit={event => void save(event)}>
            <label>Tên sự kiện<input {...field('title')} required maxLength={255} placeholder="Ví dụ: Tháng đọc sách mùa xuân" /></label>
            <label>Thông báo ngắn<input {...field('description')} required maxLength={5000} placeholder="Một câu hiện trên đầu trang chủ" /></label>
            <label>Nội dung chi tiết<textarea {...field('content')} rows={7} placeholder="Hỗ trợ HTML" /></label>
            <div className="admin-form-actions"><button className="primary-btn small" disabled={staff.locked || !form.title.trim() || !form.description.trim()}>Lưu bản nháp</button></div>
        </form>
        <SectionHeading divider title={`${events.length} sự kiện`} />
        <ul className="admin-event-list">{events.map(event => <li key={event.id}>
            <div className="admin-event-summary"><div><strong>{event.title}</strong><span className={`admin-status ${event.status === 'active' ? 'is-attention' : ''}`}>{statusNames[event.status]}</span></div><p>{event.description}</p></div>
            <div className="admin-row-actions">
                <Link className="outline-btn small" to={paths.event(event.id)}>Xem trước<span className="sr-only"> {event.title}</span></Link>
                {event.status !== 'active' && <button type="button" className="primary-btn small" disabled={staff.locked} onClick={() => void change('Đang phát hành sự kiện', 'Sự kiện đang hiển thị trên trang chủ.', () => setStatus(event, 'active'))}>Phát hành<span className="sr-only"> {event.title}</span></button>}
                <button type="button" className="admin-icon-button admin-delete" disabled={staff.locked} aria-label={`Xóa sự kiện ${event.title}`} onClick={() => void remove(event)}><Icons.Trash size={17} /></button>
            </div></li>)}</ul>
        {!events.length && staff.ready && <EmptyList title="Chưa có sự kiện" description="Soạn và lưu bản nháp đầu tiên bằng biểu mẫu phía trên." />}
    </>;
}
