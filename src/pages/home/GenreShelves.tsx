import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { paths } from '../../app/paths';
import BunkoCover from '../../components/BunkoCover';
import type { HomeFeed } from '../../types';
import { genreStyle } from '../../utils/bunkoCover';

const FEATURED = 4;
const dayNumber = () => Math.floor(Date.now() / 86_400_000);

/** Mỗi ngày bày bốn thể loại khác nhau, phần còn lại là link chữ. */
export function GenreShelves({ feed }: { feed: HomeFeed }) {
    const genres = feed.genres.filter(item => Number(item.count) > 0);
    if (!genres.length) return null;
    const start = genres.length > FEATURED ? dayNumber() % genres.length : 0;
    const rotated = [...genres.slice(start), ...genres.slice(0, start)];
    return <section aria-labelledby="home-genres">
        <div className="home-heading"><h2 id="home-genres">Tuyển tập theo thể loại</h2></div>
        <div className="genre-shelves">{rotated.slice(0, FEATURED).map(({ genre, count }) => {
            const style = genreStyle(genre);
            const covers = feed.novels.filter(novel => novel.genre?.split(',').some(name => name.trim() === genre) || novel.tags?.includes(genre)).slice(0, 3);
            return <Link key={genre} className="genre-shelf" to={paths.explore({ genre })} style={{ '--genre': style.bg } as CSSProperties}>
                <span className="genre-kanji" lang="ja" aria-hidden="true">{style.kanji}</span>
                <span className="genre-name"><strong>{genre}</strong><span>{count} truyện</span></span>
                <span className="genre-covers">{covers.map(novel => <BunkoCover key={novel.id} novel={novel} alt="" loading="lazy" />)}</span>
            </Link>;
        })}</div>
        {rotated.length > FEATURED && <p className="genre-links">{rotated.slice(FEATURED).map(({ genre }) => <Link key={genre} to={paths.explore({ genre })}>{genre}</Link>)}</p>}
    </section>;
}
