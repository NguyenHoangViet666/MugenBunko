import { useState } from 'react';
import { plainText } from '../../utils/plainText';

export const PAGE_SIZE = 10;

/** Tìm không dấu và chia trang cho một danh sách đã có sẵn trong máy. */
export function useListView<T>(items: T[], text: (item: T) => string, filter: (item: T, choice: string) => boolean = () => true) {
    const [query, setQuery] = useState('');
    const [choice, setChoice] = useState('all');
    const [chosenPage, setPage] = useState(1);
    const words = plainText(query.trim());
    const found = items.filter(item => (choice === 'all' || filter(item, choice)) && (!words || plainText(text(item)).includes(words)));
    const page = Math.min(chosenPage, Math.max(1, Math.ceil(found.length / PAGE_SIZE)));
    return {
        query, choice, page, setPage, total: found.length,
        visible: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
        filtered: Boolean(query) || choice !== 'all',
        search: (value: string) => { setQuery(value); setPage(1); },
        choose: (value: string) => { setChoice(value); setPage(1); },
        reset: () => { setQuery(''); setChoice('all'); setPage(1); },
    };
}
export type ListView = Omit<ReturnType<typeof useListView>, 'visible'>;
