import { useCallback, useRef, useState } from 'react';
import { errorMessage } from '@/services/api/client';

/** Chạy một thao tác gửi lên máy chủ: chặn bấm hai lần, giữ câu báo lỗi. Trả về true khi xong. */
export function useTask() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = useCallback(async (action: () => Promise<unknown>) => {
    if (lock.current) return false;
    lock.current = true; setBusy(true); setError('');
    try { await action(); return true; }
    catch (reason) { setError(errorMessage(reason)); return false; }
    finally { lock.current = false; setBusy(false); }
  }, []);
  return { busy, error, setError, run };
}
