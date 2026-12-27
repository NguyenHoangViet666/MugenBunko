import { useState } from 'react';
import { api, errorMessage } from '../../api/client';
import { Dialog } from '../../components/Dialog';
import { PageLoading } from '../../components/LoadState';
import { useRemote } from '../../hooks/useRemote';
import { useFeedback } from '../../state/feedback';
import type { Chapter } from '../../types';
import type { DraftFields } from '../../utils/studioDraft';
import { htmlToText } from '../../utils/studioDraft';

interface Version { id: number; title: string; volumeName: string; wordCount: number; source: string; createdAt: string; editorName: string }
const sources: Record<string, string> = { autosave: 'Tự động lưu', restore: 'Khôi phục', 'before-restore': 'Trước khi khôi phục', save: 'Bạn lưu' };

export function VersionHistory({ chapterId, draft, onClose, onRestored }: { chapterId: number; draft: DraftFields; onClose: () => void; onRestored: (chapter: Chapter) => void }) {
    const { confirm } = useFeedback();
    const { data: versions, error: loadError, reload } = useRemote<Version[]>(`/chapters/${chapterId}/versions`, { fallback: 'Không thể tải lịch sử phiên bản.' });
    const [chosen, setChosen] = useState<number | null>(null);
    const snapshot = useRemote<Chapter>(chosen === null ? null : `/chapters/${chapterId}/versions/${chosen}`, { fallback: 'Không thể xem phiên bản này.' });
    const [restoring, setRestoring] = useState(false);
    const [restoreError, setRestoreError] = useState('');
    const error = restoreError || snapshot.error || loadError;

    const restore = async () => {
        if (chosen === null) return;
        // Bản đang viết dở được gửi kèm để máy chủ cất vào lịch sử trước khi ghi đè.
        if (!draft.title.trim() || !draft.volumeName.trim()) { setRestoreError('Hãy điền tiêu đề và tập của bản đang viết trước khi khôi phục.'); return; }
        if (!await confirm('Khôi phục phiên bản này thành bản nháp? Bản đang viết được cất vào lịch sử trước.')) return;
        setRestoring(true); setRestoreError('');
        try { onRestored(await api<Chapter>(`/chapters/${chapterId}/versions/${chosen}/restore`, { method: 'POST', body: { currentDraft: draft }, fallback: 'Không thể khôi phục bản thảo.' })); }
        catch (problem) { setRestoreError(errorMessage(problem)); setRestoring(false); }
    };

    return <Dialog title="Lịch sử phiên bản" label="Lịch sử phiên bản" size="large" busy={restoring} onClose={onClose}>
        <div className="version-history">
            <p className="muted">Giữ 50 phiên bản gần nhất.</p>
            {error && <p className="form-error" role="alert">{error} {loadError && <button type="button" className="text-action" onClick={() => void reload(true)}>Thử lại</button>}</p>}
            {!versions ? !loadError && <PageLoading reader /> : <div className="version-history-layout">
                <ul className="version-list">{versions.map(version => <li key={version.id}>
                    <button type="button" className="version-list-item" disabled={restoring} aria-pressed={chosen === version.id} onClick={() => setChosen(version.id)}>
                        <strong>{version.title}</strong>
                        <small>{new Date(version.createdAt).toLocaleString('vi-VN')}</small>
                        <small>{version.wordCount.toLocaleString('vi-VN')} từ, {sources[version.source] || 'Bạn lưu'}</small>
                    </button>
                </li>)}
                    {!versions.length && <li className="muted">Chưa có phiên bản nào. Lần lưu tới sẽ tạo phiên bản đầu tiên.</li>}</ul>
                <div className="version-preview" aria-live="polite">
                    {snapshot.data ? <>
                        <p className="muted">{snapshot.data.volume_name}</p>
                        <h4>{snapshot.data.title}</h4>
                        <pre>{htmlToText(snapshot.data.content || '')}</pre>
                        <button type="button" className="primary-btn" disabled={restoring} onClick={() => void restore()}>{restoring ? 'Đang khôi phục…' : 'Khôi phục thành bản nháp'}</button>
                    </> : <p className="muted">{chosen === null ? 'Chọn một phiên bản để xem lại.' : !snapshot.error && 'Đang mở phiên bản…'}</p>}
                </div>
            </div>}
        </div>
    </Dialog>;
}
