import { useCallback, useEffect, useState } from 'react';

/** Đếm lùi từng giây, dùng cho nút gửi lại mã. */
export function useCountdown() {
  const [until, setUntil] = useState(0);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!until) return;
    const tick = () => { const left = Math.max(0, Math.ceil((until - Date.now()) / 1000)); setSeconds(left); if (!left) setUntil(0); };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [until]);
  return { seconds, start: useCallback((length: number) => setUntil(Date.now() + length * 1000), []), stop: useCallback(() => { setUntil(0); setSeconds(0); }, []) };
}
