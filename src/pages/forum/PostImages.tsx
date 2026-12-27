import { useEffect, useState } from 'react';
import { Icons } from '../../components/Icons';
import { useDialogFocus } from '../../hooks/useDialogFocus';

const SHOWN = 4;

export function PostImages({ images }: { images: string[] }) {
    const [open, setOpen] = useState<number | null>(null);
    if (!images.length) return null;
    const extra = images.length - SHOWN;
    return <>
        <div className="post-images" data-count={Math.min(images.length, SHOWN)}>
            {images.slice(0, SHOWN).map((url, index) => <button type="button" key={url} aria-label={`Xem ảnh ${index + 1} trong ${images.length}`} onClick={() => setOpen(index)}>
                <img src={url} alt="" loading="lazy" />
                {extra > 0 && index === SHOWN - 1 && <span aria-hidden="true">+{extra}</span>}
            </button>)}
        </div>
        {open !== null && <Lightbox images={images} index={open} onChange={setOpen} />}
    </>;
}

function Lightbox({ images, index, onChange }: { images: string[]; index: number; onChange: (index: number | null) => void }) {
    const ref = useDialogFocus(true);
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onChange(null);
            else if (event.key === 'ArrowLeft' && index > 0) onChange(index - 1);
            else if (event.key === 'ArrowRight' && index < images.length - 1) onChange(index + 1);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [images.length, index, onChange]);
    return <div className="lightbox" onClick={event => { if (event.target === event.currentTarget) onChange(null); }}>
        <section ref={ref} role="dialog" aria-modal="true" aria-label={`Ảnh ${index + 1} trong ${images.length}`}>
            <img src={images[index]} alt="" />
            <div className="lightbox-controls">
                {images.length > 1 && <>
                    <button type="button" aria-label="Ảnh trước" disabled={index === 0} onClick={() => onChange(index - 1)}><Icons.ChevronLeft size={22} /></button>
                    <span>{index + 1} / {images.length}</span>
                    <button type="button" aria-label="Ảnh sau" disabled={index === images.length - 1} onClick={() => onChange(index + 1)}><Icons.ChevronRight size={22} /></button>
                </>}
                <button type="button" aria-label="Đóng ảnh" onClick={() => onChange(null)}><Icons.X size={22} /></button>
            </div>
        </section>
    </div>;
}
