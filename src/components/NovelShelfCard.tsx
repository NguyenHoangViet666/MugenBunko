import { Link } from 'react-router';
import { paths } from '../app/paths';
import type { Novel } from '../types';
import { authorName, publishedChapterCount } from '../utils/novelSummary';
import type { ReadingProgress } from '../utils/readingProgress';
import BunkoCover from './BunkoCover';
import { Icons } from './Icons';
import '../styles/library.css';

interface NovelShelfCardProps { novel: Novel; progress?: ReadingProgress | null; onRead?: () => void; onRemove?: () => void }

export function NovelShelfCard({ novel, progress, onRead, onRemove }: NovelShelfCardProps) {
    const completed = progress?.completedChapterIds || [];
    const read = novel.detailsLoaded === false ? completed.length : (novel.chapters || []).filter(chapter => chapter.status === 'published' && completed.includes(chapter.id)).length;
    const count = publishedChapterCount(novel);
    const percentage = count ? Math.min(100, Math.round(read / count * 100)) : 0;
    return <article className="novel-shelf-card">
        <Link className="shelf-cover-link" to={paths.novel(novel.id)} tabIndex={-1} aria-hidden="true"><BunkoCover novel={novel} className="shelf-novel-cover" alt="" loading="lazy" /></Link>
        <div className="shelf-novel-info">
            <h3 className="shelf-novel-title"><Link to={paths.novel(novel.id)}>{novel.title}</Link></h3>
            <p className="shelf-novel-author">{authorName(novel)}{novel.genre && `, ${novel.genre.split(',')[0]}`}</p>
            {progress && <div className="shelf-progress"><div><span>Đang ở chương {progress.chapterIndex + 1}</span><span>Xong {percentage}%</span></div>
                <progress max="100" value={percentage} aria-label="Số chương đã đọc xong" /></div>}
            <div className="shelf-card-actions">
                {onRead && <button className="primary-btn small" onClick={onRead}>{progress ? 'Đọc tiếp' : 'Đọc ngay'}</button>}
                {onRemove && <button className="outline-btn small" onClick={onRemove} aria-label={`Bỏ ${novel.title} khỏi kệ`}><Icons.Trash size={12} /> Bỏ khỏi kệ</button>}
            </div>
        </div>
    </article>;
}
