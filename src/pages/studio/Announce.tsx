import { useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorMessage } from '../../api/client';
import { useFeedback } from '../../state/feedback';
import { clearCache } from '../../utils/sessionCache';

export function Announce({ novelId }: { novelId: number }) {
    const { showToast } = useFeedback();
    const [text, setText] = useState('');
    const [busy, setBusy] = useState(false);
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        try {
            await api('/announcements', { method: 'POST', body: { novelId, text: text.trim() }, fallback: 'Chưa đăng được thông báo.' });
            clearCache('announcements');
            setText('');
            showToast('Đã đăng thông báo cho độc giả.');
        } catch (error) { showToast(errorMessage(error)); }
        finally { setBusy(false); }
    };
    return <section className="studio-panel">
        <h2>Nhắn độc giả</h2>
        <form onSubmit={event => void submit(event)}>
            <textarea aria-label="Nội dung thông báo" rows={3} value={text} placeholder="Lịch ra chương, tin về truyện…" onChange={event => setText(event.target.value)} />
            <button type="submit" className="outline-btn small" disabled={busy || !text.trim()}>Đăng thông báo</button>
        </form>
    </section>;
}
