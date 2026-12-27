import { Link } from 'react-router';
import { paths } from '../app/paths';
import { useReading } from '../state/reading';
import { useSession } from '../state/session';
import type { Novel } from '../types';
import { authorName, averageStars, novelStatus, publishedChapterCount, readCount } from '../utils/novelSummary';
import BunkoCover from './BunkoCover';
import { Icons } from './Icons';
import '../styles/novel-card.css';

function BookmarkButton({ novel }: { novel: Novel }) {
    const { user } = useSession();
    const { toggleBookmark } = useReading();
    const saved = Boolean(user?.bookmarks.includes(novel.id));
    const label = saved ? `Bỏ ${novel.title} khỏi tủ sách` : `Lưu ${novel.title} vào tủ sách`;
    return <button type="button" className={`novel-save ${saved ? 'is-saved' : ''}`} aria-pressed={saved} aria-label={label} title={saved ? 'Bỏ khỏi tủ sách' : 'Lưu vào tủ sách'}
        onClick={() => void toggleBookmark(novel.id)}><Icons.Bookmark size={16} filled={saved} /></button>;
}

function NovelStats({ novel }: { novel: Novel }) {
    const stars = averageStars(novel);
    return <p className="novel-stats">{stars !== 'N/A' && <span className="novel-stars"><Icons.Star size={12} /> {stars}</span>}<span>{readCount(novel)}</span></p>;
}

/** Truyện trong lưới: bìa là chính, chữ chỉ đủ để chọn. */
export function NovelCard({ novel }: { novel: Novel }) {
    return <article className="novel-card">
        <div className="novel-card-cover">
            <Link to={paths.novel(novel.id)} tabIndex={-1} aria-hidden="true"><BunkoCover novel={novel} alt="" loading="lazy" /></Link>
            <BookmarkButton novel={novel} />
        </div>
        <h3 className="novel-card-title"><Link to={paths.novel(novel.id)}>{novel.title}</Link></h3>
        <p className="novel-card-author">{authorName(novel)}</p>
        <NovelStats novel={novel} />
    </article>;
}

/** Truyện trong danh sách chi tiết: có tóm tắt để đọc lướt. */
export function NovelRow({ novel }: { novel: Novel }) {
    const chapters = publishedChapterCount(novel);
    return <article className="novel-row">
        <Link className="novel-row-cover" to={paths.novel(novel.id)} tabIndex={-1} aria-hidden="true"><BunkoCover novel={novel} alt="" loading="lazy" /></Link>
        <div className="novel-row-body">
            <h3><Link to={paths.novel(novel.id)}>{novel.title}</Link></h3>
            <p className="novel-card-author">{authorName(novel)}, {novel.genre?.split(',')[0] || 'Tiểu thuyết'}, {novel.type === 'oneshot' ? 'truyện ngắn' : `${chapters} chương, ${novelStatus(novel).toLocaleLowerCase('vi')}`}</p>
            {novel.summary && <p className="novel-row-summary">{novel.summary}</p>}
            <NovelStats novel={novel} />
        </div>
        <BookmarkButton novel={novel} />
    </article>;
}
