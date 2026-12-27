import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api, errorMessage } from '../../api/client';
import { paths } from '../../app/paths';
import { Icons } from '../../components/Icons';
import { PageError, PageLoading } from '../../components/LoadState';
import { useNovelList } from '../../hooks/useNovel';
import { useFeedback } from '../../state/feedback';
import { useSession } from '../../state/session';
import type { Chapter, Novel } from '../../types';
import { clearCache } from '../../utils/sessionCache';
import { Announce } from './Announce';
import { ChapterEditor } from './ChapterEditor';
import { volumeOf } from './chapterStatus';
import { ChapterTree } from './ChapterTree';
import { NovelForm } from './NovelForm';
import { NovelPicker } from './NovelPicker';
import { VolumeDialog } from './StudioDialogs';
import type { VolumeAction } from './StudioDialogs';
import { useStudioEditor } from './useStudioEditor';
import '../../styles/studio.css';

const recentKey = (userId: number) => `mugen_studio_recent_${userId}`;
const readRecent = (userId: number): { novelId: number; chapterId: number } | null => {
    try { return JSON.parse(localStorage.getItem(recentKey(userId)) || 'null'); } catch { return null; }
};
const sum = (novels: Novel[], value: (novel: Novel) => number | undefined) => novels.reduce((total, novel) => total + Number(value(novel) || 0), 0).toLocaleString('vi-VN');

export default function AuthorStudio() {
    const user = useSession().user!;
    const { hasRole } = useSession();
    const { showToast, confirm } = useFeedback();
    const [params, setParams] = useSearchParams();
    const { novels, loading, error, reload, setNovels } = useNovelList({ scope: 'mine' });
    const novelId = Number(params.get('novel')) || null;
    const chapterId = Number(params.get('chapter')) || null;
    const novel = novels.find(item => item.id === novelId);
    const chapters = useMemo(() => novel?.chapters || [], [novel]);
    const chapter = chapters.find(item => item.id === chapterId);
    const volumes = [...new Set(chapters.map(volumeOf))];
    const canWrite = hasRole('author', 'moderator', 'admin');

    const contentRef = useRef<HTMLDivElement>(null);
    const latest = useRef(novels);
    useEffect(() => { latest.current = novels; });
    const chapterUpdated = useCallback((changed: Chapter) => setNovels(latest.current.map(item => item.id !== changed.novel_id ? item
        : { ...item, chapters: item.chapters?.map(existing => existing.id === changed.id ? { ...existing, ...changed, content: undefined } : existing) })), [setNovels]);
    const editor = useStudioEditor({ userId: user.id, chapter, novelId, contentRef, onUpdated: chapterUpdated, showToast });

    const [marked, setMarked] = useState<Set<number>>(new Set());
    const [focus, setFocus] = useState(false);
    const [structureBusy, setStructureBusy] = useState(false);
    const lock = useRef(false);
    const [problem, setProblem] = useState('');
    const [volumeAction, setVolumeAction] = useState<VolumeAction | null>(null);
    const [form, setForm] = useState<{ novel?: Novel } | null>(null);
    const busy = structureBusy || editor.busy;

    const open = (nextNovel: number | null, nextChapter: number | null = null) => {
        if (nextNovel !== novelId) setMarked(new Set());
        setParams(nextNovel ? { novel: String(nextNovel), ...(nextChapter && { chapter: String(nextChapter) }) } : {});
        if (nextNovel && nextChapter) {
            try { localStorage.setItem(recentKey(user.id), JSON.stringify({ novelId: nextNovel, chapterId: nextChapter })); } catch { /* Chỉ là lối tắt. */ }
        }
    };
    const canLeave = async () => !editor.dirty || editor.persist() || confirm('Chưa lưu được bản dự phòng. Rời chương sẽ mất phần chưa lưu. Vẫn rời đi?');
    const goTo = async (nextNovel: number | null, nextChapter: number | null = null) => { if (!busy && await canLeave()) open(nextNovel, nextChapter); };
    const refresh = async () => { clearCache('novels'); await reload(true); };

    /** Việc đổi cấu trúc truyện chạy lần lượt, và không chen vào lúc trình soạn thảo đang lưu. */
    const run = async (work: () => Promise<void>) => {
        if (lock.current || editor.busy) return;
        lock.current = true; editor.onStructureBusyChange(true); setStructureBusy(true); setProblem('');
        try { await work(); }
        catch (reason) { setProblem(errorMessage(reason, 'Không thể thực hiện thao tác.')); }
        finally { lock.current = false; editor.onStructureBusyChange(false); setStructureBusy(false); }
    };
    const createChapter = async (volumeName = editor.draft.volumeName || volumes[0] || 'Tập 01') => {
        if (!novel || !await canLeave()) return;
        void run(async () => {
            const { chapterId: created } = await api<{ chapterId: number }>('/chapters', { method: 'POST', fallback: 'Chưa tạo được chương.',
                body: { novelId: novel.id, volumeName, title: `Chương ${chapters.length + 1}: Tiêu đề chương mới`, content: '', status: 'draft' } });
            await refresh();
            open(novel.id, created);
            setVolumeAction(null);
            showToast('Đã tạo chương nháp mới.');
        });
    };
    const organize = async (items: Array<{ id: number; volumeName: string }>) => {
        if (editor.dirty && !editor.persist()) throw new Error('Hãy lưu hoặc xuất bản đang viết ra tệp trước khi sắp xếp chương.');
        await api('/chapters/organize', { method: 'POST', body: { novelId: novel!.id, chapters: items } });
        const current = items.find(item => item.id === chapterId);
        if (current) editor.organizationChanged(current.volumeName);
        await refresh();
    };
    const order = () => chapters.map(item => ({ id: item.id, volumeName: volumeOf(item) }));
    const move = (id: number, direction: -1 | 1) => void run(async () => {
        const items = order();
        const from = items.findIndex(item => item.id === id), to = from + direction;
        if (to < 0 || to >= items.length) return;
        [items[from], items[to]] = [items[to], items[from]];
        await organize(items);
        showToast('Đã lưu thứ tự chương.');
    });
    const submitVolume = (name: string) => {
        if (!volumeAction) return;
        if (volumeAction.kind === 'add') { void createChapter(name); return; }
        void run(async () => {
            let items = order();
            if (volumeAction.kind === 'rename') items = items.map(item => item.volumeName === volumeAction.volume ? { ...item, volumeName: name } : item);
            else {
                const moved = items.filter(item => marked.has(item.id)).map(item => ({ ...item, volumeName: name }));
                items = items.filter(item => !marked.has(item.id));
                const last = items.map(item => item.volumeName).lastIndexOf(name);
                items.splice(last < 0 ? items.length : last + 1, 0, ...moved);
            }
            await organize(items);
            setVolumeAction(null); setMarked(new Set());
            showToast('Đã cập nhật mục lục.');
        });
    };
    const removeChapter = async () => {
        if (!chapter || !novel || !await confirm(`Xóa vĩnh viễn chương “${chapter.title}” và lịch sử của chương?`)) return;
        void run(async () => {
            await api(`/chapters/${chapter.id}`, { method: 'DELETE' });
            editor.forget(); open(novel.id); await refresh();
            showToast('Đã xóa chương.');
        });
    };
    const removeVolume = async (volumeName: string) => {
        if (!novel || !await confirm(`Xóa vĩnh viễn tập “${volumeName}” cùng tất cả chương trong tập?`)) return;
        void run(async () => {
            await api('/chapters/delete-volume', { method: 'POST', body: { novelId: novel.id, volumeName } });
            if (chapter && volumeOf(chapter) === volumeName) { editor.forget(); open(novel.id); }
            await refresh();
            showToast('Đã xóa tập.');
        });
    };
    const removeNovel = async (target: Novel) => {
        if (!await confirm(`Xóa vĩnh viễn truyện “${target.title}” cùng tất cả chương?`)) return;
        void run(async () => {
            await api(`/novels/${target.id}`, { method: 'DELETE', body: { reason: 'Tác giả tự xóa truyện' }, fallback: 'Chưa xóa được truyện.' });
            if (target.id === novelId) { editor.forget(); open(null); }
            await refresh();
            showToast('Đã xóa truyện.');
        });
    };
    const resume = () => {
        const recent = readRecent(user.id);
        if (recent && novels.some(item => item.id === recent.novelId && item.chapters?.some(existing => existing.id === recent.chapterId))) open(recent.novelId, recent.chapterId);
        else if (novels[0]) open(novels[0].id);
        else setForm({});
    };

    if (error && !novels.length) return <PageError message={error} onRetry={() => void reload(true)} />;
    if (loading && !novels.length) return <PageLoading />;
    return <div className={`page-view author-studio ${focus ? 'studio-focused' : ''} ${chapter ? 'has-chapter' : ''}`}>
        <header className="studio-header">
            <div><h1>Studio</h1>
                <p className="muted">{novels.length ? `${novels.length} truyện, ${sum(novels, item => item.reads)} lượt đọc, ${sum(novels, item => item.bookmarksCount)} lượt lưu` : 'Nơi bạn viết và đăng truyện.'}</p></div>
            <button type="button" className="outline-btn small" aria-pressed={focus} onClick={() => setFocus(!focus)}>{focus ? 'Thoát tập trung' : 'Tập trung viết'}</button>
        </header>
        {!canWrite && <p className="inline-notice" role="status">Bạn cần quyền tác giả để tạo truyện và viết chương. <Link to={paths.profile}>Đăng ký trong hồ sơ</Link></p>}
        {problem && !volumeAction && <p className="inline-notice studio-error" role="alert">{problem}</p>}
        <div className="studio-workspace">
            <aside className="studio-sidebar" aria-label="Truyện và mục lục">
                <NovelPicker novels={novels} selectedId={novelId} busy={busy} canWrite={canWrite} onSelect={id => void goTo(id)}
                    onCreate={() => void canLeave().then(leave => { if (leave) setForm({}); })} onEdit={target => setForm({ novel: target })} onDelete={target => void removeNovel(target)} />
                {novel && <ChapterTree key={novel.id} chapters={chapters} volumes={volumes} selectedId={chapterId} marked={marked} busy={busy} canWrite={canWrite}
                    onMark={setMarked} onSelect={id => { if (id !== chapterId) void goTo(novel.id, id); }} onCreate={volume => void createChapter(volume)} onMove={move}
                    onVolume={action => { setProblem(''); setVolumeAction(action); }} onDeleteVolume={volume => void removeVolume(volume)} />}
                {novel && <Announce key={`announce-${novel.id}`} novelId={novel.id} />}
            </aside>
            <section className="studio-editor-panel" aria-label="Soạn chương">
                {chapter ? <ChapterEditor key={chapter.id} chapter={chapter} novelTitle={novel!.title} volumes={volumes} editor={editor} contentRef={contentRef}
                    structureBusy={structureBusy} isAdmin={hasRole('admin')} onBack={() => void goTo(novelId)} onDelete={() => void removeChapter()} />
                    : <div className="studio-editor-empty">
                        <Icons.Feather size={36} />
                        <h2>{novel ? 'Viết chương tiếp theo' : 'Bắt đầu viết'}</h2>
                        <p>{novel ? 'Chọn một chương trong mục lục, hoặc tạo chương mới.' : 'Chọn truyện để mở mục lục.'}</p>
                        {novel ? <button type="button" className="primary-btn" disabled={!canWrite || busy} onClick={() => void createChapter()}>Viết chương mới</button>
                            : <button type="button" className="primary-btn" disabled={!canWrite && !novels.length} onClick={resume}>{novels.length ? 'Tiếp tục bản thảo gần nhất' : 'Tạo truyện đầu tiên'}</button>}
                    </div>}
            </section>
        </div>
        {volumeAction && <VolumeDialog action={volumeAction} volumes={volumes} busy={busy} error={problem} onClose={() => setVolumeAction(null)} onSubmit={submitVolume} />}
        {form && <NovelForm novel={form.novel} author={user.displayname} onClose={() => setForm(null)} onSaved={id => {
            const created = !form.novel;
            setForm(null);
            void refresh().then(() => { if (created) open(id); });
        }} />}
    </div>;
}
