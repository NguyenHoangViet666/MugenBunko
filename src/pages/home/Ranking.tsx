import { useState } from 'react';
import { Link } from 'react-router';
import { paths } from '../../app/paths';
import BunkoCover from '../../components/BunkoCover';
import type { Novel } from '../../types';
import { averageStars, readCount } from '../../utils/novelSummary';

const boards = [
    { id: 'reads', name: 'Lượt đọc', score: readCount },
    { id: 'stars', name: 'Điểm', score: (novel: Novel) => novel.reviewsCount ? `${averageStars(novel)} sao, ${novel.reviewsCount} đánh giá` : 'Chưa có đánh giá' },
    { id: 'bookmarks', name: 'Lượt lưu', score: (novel: Novel) => `${Number(novel.bookmarksCount || 0).toLocaleString('vi-VN')} lượt lưu` },
];

export function Ranking({ rankings, novels }: { rankings: Record<string, number[]>; novels: Map<number, Novel> }) {
    const [board, setBoard] = useState(boards[0]);
    return <section className="home-ranking" aria-labelledby="home-ranking">
        <div className="home-heading"><h2 id="home-ranking">Xếp hạng</h2></div>
        <div className="segmented" role="group" aria-label="Xếp theo">{boards.map(item => <button type="button" key={item.id} aria-pressed={item.id === board.id} onClick={() => setBoard(item)}>{item.name}</button>)}</div>
        <ol>{(rankings[board.id] || []).flatMap(id => novels.get(id) || []).map(novel => <li key={novel.id}>
            <Link to={paths.novel(novel.id)}><BunkoCover novel={novel} className="thumb-cover" alt="" loading="lazy" /><span><strong>{novel.title}</strong><span>{board.score(novel)}</span></span></Link>
        </li>)}</ol>
    </section>;
}
