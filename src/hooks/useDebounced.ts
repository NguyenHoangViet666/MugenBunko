import { useEffect, useState } from 'react';

/** Giá trị chỉ đổi khi người dùng đã ngừng gõ một lúc. */
export function useDebounced<T>(value: T, delay = 220): T {
    const [settled, setSettled] = useState(value);
    useEffect(() => {
        const timer = window.setTimeout(() => setSettled(value), delay);
        return () => window.clearTimeout(timer);
    }, [value, delay]);
    return settled;
}
