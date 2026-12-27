import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { paths } from '../../app/paths';
import { NovelCard } from '../../components/NovelCard';
import { useReading } from '../../state/reading';
import type { HomeFeed, Novel } from '../../types';
import { recommendNovels } from './recommend';

const SHOWN = 10;

export function Discover({ feed, novels }: { feed: HomeFeed; novels: Map<number, Novel> }) {
    const { novels: known } = useReading();
    const recommended = useMemo(() => recommendNovels(feed.novels, known, SHOWN), [feed.novels, known]);
    const pick = (section: string) => (feed.sections[section] || []).flatMap(id => novels.get(id) || []);
    const shelves = [
        { id: 'for-you', name: 'Hợp gu của bạn', items: recommended, more: paths.explore() },
        { id: 'trending', name: 'Đọc nhiều', items: pick('trending'), more: paths.explore() },
        { id: 'newest', name: 'Mới đăng', items: pick('newest'), more: paths.explore({ sort: 'new' }) },
        { id: 'oneshot', name: 'Truyện ngắn', items: pick('oneshot'), more: paths.explore({ type: 'oneshot' }) },
        { id: 'completed', name: 'Trọn bộ', items: pick('completed'), more: paths.explore({ status: 'completed' }) },
    ].filter(shelf => shelf.items.length);
    const [chosen, setChosen] = useState('');
    const shelf = shelves.find(item => item.id === chosen) || shelves[0];
    if (!shelf) return null;
    return <section aria-labelledby="home-discover">
        <div className="home-heading"><h2 id="home-discover">Khám phá</h2><Link to={shelf.more}>Xem tất cả</Link></div>
        <div className="segmented" role="group" aria-label="Chọn kệ truyện">{shelves.map(item => <button type="button" key={item.id} aria-pressed={item.id === shelf.id} onClick={() => setChosen(item.id)}>{item.name}</button>)}</div>
        <div className="novel-grid">{shelf.items.slice(0, SHOWN).map(novel => <NovelCard key={novel.id} novel={novel} />)}</div>
    </section>;
}
