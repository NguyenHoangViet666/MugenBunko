import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { paths } from '../../app/paths';
import { Icons } from '../../components/Icons';
import type { Chapter, Novel } from '../../types';
import type { ReadingProgress } from '../../utils/readingProgress';

interface Entry { chapter: Chapter; index: number }

function groupByVolume(chapters: Chapter[]): Array<{ name: string; entries: Entry[] }> {
    const volumes = new Map<string, Entry[]>();
    chapters.forEach((chapter, index) => {
        const name = chapter.volume_name || chapter.volume || 'Các chương';
        volumes.set(name, [...(volumes.get(name) || []), { chapter, index }]);
    });
    return [...volumes].map(([name, entries]) => ({ name, entries }));
}

export function ChapterList({ novel, chapters, progress }: { novel: Novel; chapters: Chapter[]; progress: ReadingProgress | null }) {
    const [newestFirst, setNewestFirst] = useState(false);
    const volumes = useMemo(() => {
        const groups = groupByVolume(chapters);
        return newestFirst ? groups.reverse().map(group => ({ ...group, entries: group.entries.reverse() })) : groups;
    }, [chapters, newestFirst]);

    return <section className="content-box" aria-labelledby="chapter-list-title">
        <div className="content-box-heading">
            <h3 id="chapter-list-title">Mục lục <span className="muted">({chapters.length} chương)</span></h3>
            {chapters.length > 1 && <button type="button" className="outline-btn small" onClick={() => setNewestFirst(value => !value)}>
                {newestFirst ? <Icons.SortDesc size={14} /> : <Icons.SortAsc size={14} />} {newestFirst ? 'Mới nhất trước' : 'Cũ nhất trước'}
            </button>}
        </div>
        {!chapters.length && <p className="muted">Tác phẩm chưa có chương công khai.</p>}
        {volumes.map(volume => <div key={volume.name} className="chapter-volume">
            <h4>{volume.name}</h4>
            <ol className="chapter-rows">
                {volume.entries.map(({ chapter, index }) => <li key={chapter.id}>
                    <Link to={paths.reader(novel.id, index)} className={`chapter-row ${progress?.completedChapterIds.includes(chapter.id) ? 'is-read' : ''}`}
                        aria-current={progress?.chapterId === chapter.id ? 'true' : undefined}>
                        <span className="chapter-row-title">{chapter.title}</span>
                        <span className="chapter-row-meta">
                            <span>{Number(chapter.word_count || 0).toLocaleString('vi')} từ</span>
                            <span>{(chapter.date || new Date(chapter.created_at).toLocaleDateString('vi-VN')).split(' ')[0]}</span>
                        </span>
                    </Link>
                </li>)}
            </ol>
        </div>)}
    </section>;
}
