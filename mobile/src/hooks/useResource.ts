import { useCallback, useRef, useState, type DependencyList } from 'react';
import { useFocusEffect } from 'expo-router';
import { errorMessage } from '@/services/api/client';

/** Tải dữ liệu mỗi khi màn hình được mở lại; kết quả của lần tải cũ bị bỏ qua. */
export function useResource<T>(loader: () => Promise<T>, deps: DependencyList = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const generation = useRef(0);
  const reload = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true); setError('');
    try { const result = await loader(); if (current === generation.current) setData(result); }
    catch (reason) { if (current === generation.current) setError(errorMessage(reason)); }
    finally { if (current === generation.current) setLoading(false); }
  }, deps);
  useFocusEffect(useCallback(() => { void reload(); return () => { generation.current++; }; }, [reload]));
  return { data, setData, loading, error, reload };
}
