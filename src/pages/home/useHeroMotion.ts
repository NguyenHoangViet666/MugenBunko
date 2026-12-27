import { useEffect, useMemo, useState } from 'react';
import type { FocusEvent, PointerEvent, RefObject } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';

/** Kệ đề cử chỉ tự chuyển khi có người nhìn mà không ai đang trỏ, focus hay bấm dừng. */
export function useHeroMotion(ref: RefObject<HTMLElement | null>) {
    const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
    const [stopped, setStopped] = useState(false);
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const [tabVisible, setTabVisible] = useState(() => !document.hidden);
    const [inView, setInView] = useState(true);
    useEffect(() => {
        const onVisibility = () => setTabVisible(!document.hidden);
        document.addEventListener('visibilitychange', onVisibility);
        return () => document.removeEventListener('visibilitychange', onVisibility);
    }, []);
    useEffect(() => {
        if (!ref.current) return;
        const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [ref]);
    const handlers = useMemo(() => ({
        onPointerEnter: (event: PointerEvent) => { if (event.pointerType === 'mouse') setHovered(true); },
        onPointerLeave: () => setHovered(false),
        // Nút bấm bằng chuột cũng giữ focus; chỉ dừng khi người dùng đang đi bằng bàn phím.
        onFocus: (event: FocusEvent) => setFocused(event.target.matches(':focus-visible')),
        onBlur: () => setFocused(false),
    }), []);
    return { reduced, stopped, setStopped, paused: stopped || hovered || focused || !tabVisible || !inView, handlers };
}
