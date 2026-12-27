import type { CatalogPage, Chapter, HomeFeed, Novel } from '@/types';
import api from './client';

export const getHome = async () => (await api.get<HomeFeed>('/novels/home')).data;
export const getGenres = async () => (await api.get<{ name: string }[]>('/genres')).data.map(genre => genre.name);
export const getChapter = async (id: number) => (await api.get<Chapter>(`/chapters/${id}`)).data;

export interface CatalogFilters { q?: string; ids?: string; genre?: string; type?: string; status?: string; sort?: string; page?: number; limit?: number }
export const searchCatalog = async (filters: CatalogFilters) => (await api.get<CatalogPage>('/novels/catalog', { params: filters })).data;

/** Một truyện với đủ mục lục. Tác giả và kiểm duyệt viên thấy cả chương chưa đăng. */
export const getNovel = async (id: number) => (await api.get<Novel>(`/novels/${id}`)).data;
export const publishedChapters = (novel: Novel) => (novel.chapters || []).filter(chapter => chapter.status === 'published');

/** Các danh sách có thể dài hơn một trang: truyện của tôi, tủ sách, truyện của một tác giả. */
export async function listNovels(filter: { scope?: 'mine' | 'library'; author?: string } = {}): Promise<Novel[]> {
  const novels: Novel[] = [];
  for (let page: string | undefined = '1'; page;) {
    const response: { data: Novel[]; headers: Record<string, unknown> } = await api.get<Novel[]>('/novels', { params: { ...filter, page, limit: 100 } });
    novels.push(...response.data);
    page = String(response.headers['x-next-page'] || '') || undefined;
  }
  return novels;
}
