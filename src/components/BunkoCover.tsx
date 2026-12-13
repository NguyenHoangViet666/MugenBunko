import { useState, type CSSProperties } from 'react';
import { coverArt, hasUploadedCover, type CoverNovel } from '../utils/bunkoCover';
import '../styles/bunko-cover.css';

interface BunkoCoverProps {
    novel: CoverNovel;
    /** Class cũ của thẻ <img> ở chỗ dùng: giữ kích thước và bo góc như trước. */
    className?: string;
    style?: CSSProperties;
    /** alt="" nghĩa là bìa chỉ để trang trí (tên truyện đã có ở cạnh). */
    alt?: string;
    loading?: 'lazy' | 'eager';
}

/**
 * Bìa truyện: ảnh tác giả tải lên nếu có, nếu không thì bìa bunko sinh tự động
 * (màu nhãn theo thể loại, hoa văn truyền thống, dải obi ghi trạng thái).
 * Ảnh tải lên bị lỗi cũng rơi về bìa sinh.
 */
export default function BunkoCover({ novel, className = '', style, alt, loading }: BunkoCoverProps) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const label = alt ?? novel.title;

    if (hasUploadedCover(novel.cover) && failedSrc !== novel.cover) {
        const src = novel.cover;
        return <img className={className || undefined} style={style} src={src} alt={label} loading={loading} onError={() => setFailedSrc(src)} />;
    }

    const art = coverArt(novel);
    const decorative = label === '';
    const artStyle = { '--bk-bg': art.bg, '--bk-pattern': art.pattern, '--bk-pattern-size': art.patternSize } as CSSProperties;

    return (
        <span
            className={`bunko-cover ${className}`.trim()}
            style={style}
            role={decorative ? undefined : 'img'}
            aria-label={decorative ? undefined : label}
            aria-hidden={decorative || undefined}
        >
            <span className="bunko-art" style={artStyle} data-len={art.lengthClass}>
                <span className="bunko-pattern" />
                <span className="bunko-head">
                    {art.label && <span className="bunko-label">{art.label}</span>}
                    <span className="bunko-seal" lang="ja">{art.kanji}</span>
                </span>
                <span className="bunko-title">{novel.title}</span>
                {art.author && <span className="bunko-author">{art.author}</span>}
                <span className="bunko-obi">
                    <span className="bunko-obi-jp" lang="ja">{art.obiJp}</span>
                    <span className="bunko-obi-vi">
                        <span className="bunko-obi-status">{art.obiVi}</span>
                        {art.chapters && <span className="bunko-obi-count">{art.chapters}</span>}
                    </span>
                </span>
            </span>
        </span>
    );
}
