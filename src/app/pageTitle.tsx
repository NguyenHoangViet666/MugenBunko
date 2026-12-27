import { createContext, useContext, useEffect } from 'react';

export const PageTitleContext = createContext<(title: string) => void>(() => {});

/** Trang nào có tên riêng (như tên truyện) thì gọi hook này để đổi tiêu đề tab và đường dẫn phía trên. */
export function usePageTitle(title?: string | null) {
    const setTitle = useContext(PageTitleContext);
    useEffect(() => {
        if (!title) return;
        setTitle(title);
        return () => setTitle('');
    }, [setTitle, title]);
}
