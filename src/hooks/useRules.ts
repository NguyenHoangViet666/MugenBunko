import { useRemote } from './useRemote';
import type { Rule } from '../types';

const none: Rule[] = [];

export function useRules() {
    const { data, error, loading, reload, setData } = useRemote<Rule[]>('/policies', { fallback: 'Chưa tải được quy định cộng đồng. Vui lòng thử lại.' });
    return { rules: data || none, setRules: setData, loading, error, retry: () => void reload(true) };
}
