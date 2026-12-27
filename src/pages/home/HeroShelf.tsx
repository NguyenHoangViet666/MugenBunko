import { useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { paths } from '../../app/paths';
import BunkoCover from '../../components/BunkoCover';
import { Icons } from '../../components/Icons';
import { useReading } from '../../state/reading';
import { useSession } from '../../state/session';
import type { Novel } from '../../types';
import { coverArt } from '../../utils/bunkoCover';
import { authorName, averageStars, novelStatus, publishedChapterCount } from '../../utils/novelSummary';
import { getReadingProgress } from '../../utils/readingProgress';
import { useHeroMotion } from './useHeroMotion';

/** Kệ đề cử: các cuốn đứng xếp gáy, cuốn đang giới thiệu được kéo ra cho thấy bìa. */
export function HeroShelf({ novels }: { novels: Novel[] }) {
    const root = useRef<HTMLElement>(null);
    const { reduced, stopped, setStopped, paused, handlers } = useHeroMotion(root);
    const [chosen, setIndex] = useState(0);
    const index = chosen < novels.length ? chosen : 0;
    const novel = novels[index];
    const several = novels.length > 1;
    const step = (offset: number) => setIndex((index + offset + novels.length) % novels.length);

    return <section ref={root} className={`hero-shelf ${paused ? 'is-paused' : ''}`} aria-label="Truyện đề cử" {...handlers}>
        <div className="hero-inner">
            <HeroInfo key={novel.id} novel={novel} />
            <div className="hero-books">{novels.map((item, position) => <HeroBook key={item.id} novel={item} open={position === index} onOpen={() => setIndex(position)} />)}</div>
            {several && <div className="hero-controls">
                <button type="button" aria-label="Truyện trước" onClick={() => step(-1)}><Icons.ChevronLeft size={18} /></button>
                <button type="button" aria-label="Truyện sau" onClick={() => step(1)}><Icons.ChevronRight size={18} /></button>
                {!reduced && <button type="button" className="hero-motion-toggle" aria-pressed={stopped} aria-label={stopped ? 'Tiếp tục tự chuyển truyện' : 'Dừng tự chuyển truyện'}
                    onClick={() => setStopped(!stopped)}>{stopped ? <Icons.Play size={14} /> : <span className="pause-bars" aria-hidden="true" />}</button>}
                {!reduced && <span className="hero-progress" aria-hidden="true"><span key={index} className="hero-progress-fill" onAnimationEnd={() => step(1)} /></span>}
            </div>}
        </div>
    </section>;
}

function HeroInfo({ novel }: { novel: Novel }) {
    const { user } = useSession();
    const { startReading, toggleBookmark } = useReading();
    const progress = getReadingProgress(user?.username, novel);
    const saved = Boolean(user?.bookmarks.includes(novel.id));
    const stars = averageStars(novel);
    const chapters = publishedChapterCount(novel);
    return <div className="hero-info">
        <h2><Link to={paths.novel(novel.id)}>{novel.title}</Link></h2>
        <p className="hero-facts"><span>{authorName(novel)}</span>{novel.genre && <span>{novel.genre.split(',')[0]}</span>}
            <span>{novel.type === 'oneshot' ? 'Truyện ngắn' : `${chapters} chương, ${novelStatus(novel).toLocaleLowerCase('vi')}`}</span>
            {stars !== 'N/A' && <span className="novel-stars"><Icons.Star size={13} /> {stars}</span>}</p>
        <p className="hero-summary">{novel.summary}</p>
        <div className="hero-actions">
            <button type="button" className="primary-btn" onClick={() => startReading(novel.id, progress?.chapterIndex || 0)}>{progress ? `Đọc tiếp chương ${progress.chapterIndex + 1}` : 'Đọc từ đầu'}</button>
            <button type="button" className="outline-btn" aria-pressed={saved} onClick={() => void toggleBookmark(novel.id)}><Icons.Bookmark size={15} filled={saved} /> {saved ? 'Đã lưu' : 'Lưu'}</button>
        </div>
    </div>;
}

function HeroBook({ novel, open, onOpen }: { novel: Novel; open: boolean; onOpen: () => void }) {
    const art = coverArt(novel);
    return <div className={`hero-book ${open ? 'is-open' : ''}`} style={{ '--spine': art.bg } as CSSProperties}>
        <button type="button" className="hero-spine" aria-pressed={open} aria-label={`Xem ${novel.title}`} onClick={onOpen}>
            <span className="hero-spine-title">{novel.title}</span><span className="hero-spine-seal" lang="ja" aria-hidden="true">{art.kanji}</span>
        </button>
        <Link className="hero-cover" to={paths.novel(novel.id)} aria-label={`Mở trang ${novel.title}`} tabIndex={open ? undefined : -1} aria-hidden={!open || undefined}>
            <BunkoCover novel={novel} alt="" /></Link>
    </div>;
}
