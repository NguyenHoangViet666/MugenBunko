import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { paths } from '../../app/paths';
import BunkoCover from '../../components/BunkoCover';
import { Icons } from '../../components/Icons';
import { useReading } from '../../state/reading';
import { useSession } from '../../state/session';
import { publishedChapterCount } from '../../utils/novelSummary';
import { getReadingProgress, getShelfStatus } from '../../utils/readingProgress';
import { forgetReading, getReadingHistory } from '../../utils/readingHistory';

const MAX_ITEMS = 4;

export function ContinueReading() {
    const { user } = useSession();
    const { novels, sync } = useReading();
    const [version, setVersion] = useState(0);
    const items = useMemo(() => getReadingHistory(user?.username).flatMap(entry => {
        const novel = novels.find(item => item.id === entry.novelId);
        const progress = novel && getReadingProgress(user?.username, novel);
        return novel && progress && getShelfStatus(novel, progress) !== 'completed' ? [{ novel, progress, title: entry.chapterTitle }] : [];
        // Lịch sử nằm trong localStorage: đọc lại khi tiến độ vừa đồng bộ hoặc vừa bỏ bớt một mục.
    }).slice(0, MAX_ITEMS), [user?.username, novels, sync.revision, version]); // eslint-disable-line react-hooks/exhaustive-deps
    if (!items.length) return null;
    const forget = (novelId: number) => { forgetReading(user?.username, novelId); setVersion(value => value + 1); };

    return <section aria-labelledby="home-continue">
        <div className="home-heading"><h2 id="home-continue">Đọc tiếp</h2>{user && <Link to={paths.library}>Mở tủ sách</Link>}</div>
        <ul className="continue-list">{items.map(({ novel, progress, title }) => {
            const total = publishedChapterCount(novel);
            return <li key={novel.id} className="continue-item">
                <Link to={paths.reader(novel.id, progress.chapterIndex)}>
                    <BunkoCover novel={novel} className="thumb-cover" alt="" loading="lazy" />
                    <span className="continue-text"><strong>{novel.title}</strong><span>{title}</span>
                        <progress max={total || 1} value={Math.min(total, progress.chapterIndex + 1)} aria-label={`Chương ${progress.chapterIndex + 1} trên ${total}`} /></span>
                </Link>
                <button type="button" aria-label={`Bỏ ${novel.title} khỏi mục đọc tiếp`} title="Bỏ khỏi mục này" onClick={() => forget(novel.id)}><Icons.X size={14} /></button>
            </li>;
        })}</ul>
    </section>;
}
