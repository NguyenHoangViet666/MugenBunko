import { Link } from 'react-router';
import { paths } from '../../app/paths';
import BunkoCover from '../../components/BunkoCover';
import type { HomeFeed, Novel } from '../../types';
import { timeAgo } from '../../../shared/timeAgo';

export function NewChapters({ chapters, novels }: { chapters: HomeFeed['recent']; novels: Map<number, Novel> }) {
    return <section aria-labelledby="home-new-chapters">
        <div className="home-heading"><h2 id="home-new-chapters">Chương mới</h2><Link to={paths.explore({ sort: 'new' })}>Truyện mới đăng</Link></div>
        <ul className="new-chapters">{chapters.map(chapter => {
            const novel = novels.get(chapter.novel_id);
            return novel && <li key={chapter.id}>
                <Link to={paths.reader(novel.id, chapter.publishedIndex || 0)}>
                    <BunkoCover novel={novel} className="thumb-cover" alt="" loading="lazy" />
                    <span className="new-chapter-text"><strong>{chapter.title}</strong><span>{novel.title}</span><time dateTime={chapter.created_at}>{timeAgo(chapter.created_at)}</time></span>
                </Link>
            </li>;
        })}</ul>
    </section>;
}
