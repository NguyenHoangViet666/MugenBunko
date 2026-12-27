import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { NovelTile, gridStyles, useGrid } from '@/components/novel/NovelTile';
import { Button, Choices, Empty, Frame, IconButton, Input, Loading, Notice, Sheet, Txt } from '@/components/ui';
import { errorMessage } from '@/services/api/client';
import { getGenres, searchCatalog } from '@/services/api/novelService';
import type { Novel } from '@/types';

const sorts = [['reads', 'Đọc nhiều'], ['new', 'Mới đăng'], ['rating', 'Điểm cao'], ['bookmarks', 'Lưu nhiều']] as const;
const statuses = [['all', 'Mọi trạng thái'], ['ongoing', 'Đang ra'], ['completed', 'Trọn bộ']] as const;
const types = [['all', 'Mọi độ dài'], ['series', 'Truyện dài'], ['oneshot', 'Truyện ngắn']] as const;
const blank = { genre: '', sort: 'reads', status: 'all', type: 'all' };
const nameOf = (options: ReadonlyArray<readonly [string, string]>, id: string) => options.find(option => option[0] === id)?.[1] || id;

export default function ExploreScreen() {
  const params = useLocalSearchParams<{ genre?: string; q?: string }>();
  const router = useRouter();
  const [query, setQuery] = useState(params.q || '');
  const [filters, setFilters] = useState({ ...blank, genre: params.genre || '' });
  const [genres, setGenres] = useState<string[]>([]);
  const [filtering, setFiltering] = useState(false);
  const { columns, width, onLayout } = useGrid();
  const catalog = useCatalog(query, filters);

  useEffect(() => { void getGenres().then(setGenres).catch(() => {}); }, []);
  // Mở từ một thể loại hay một thẻ ở trang khác thì tìm đúng thứ đó, bỏ bộ lọc cũ.
  useEffect(() => {
    if (params.genre === undefined && params.q === undefined) return;
    setFilters({ ...blank, genre: params.genre || '' });
    setQuery(params.q || '');
    router.setParams({ genre: undefined, q: undefined });
  }, [params.genre, params.q]);

  const active = [filters.genre, filters.status !== 'all' && nameOf(statuses, filters.status), filters.type !== 'all' && nameOf(types, filters.type)].filter(Boolean);
  const set = (name: keyof typeof blank) => (value: string) => setFilters(current => ({ ...current, [name]: value }));
  return <Frame edges={['top']}>
    <View style={styles.search}>
      <View style={{ flex: 1 }}><Input accessibilityLabel="Tìm truyện" placeholder="Tìm truyện, tác giả, thẻ" value={query} onChangeText={setQuery} returnKeyType="search" autoCorrect={false} maxLength={100} /></View>
      {!!query && <IconButton icon="close" label="Xóa chữ đang tìm" onPress={() => setQuery('')} />}
      <IconButton icon="filter" label="Bộ lọc và sắp xếp" active={active.length > 0} onPress={() => setFiltering(true)} />
    </View>
    <View style={styles.body} onLayout={onLayout}>
      {width > 0 && <FlatList key={columns} data={catalog.novels} numColumns={columns} keyExtractor={novel => String(novel.id)} renderItem={({ item }) => <NovelTile novel={item} width={width} />}
        columnWrapperStyle={gridStyles.row} contentContainerStyle={[gridStyles.rows, styles.list]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        refreshing={catalog.loading && catalog.novels.length > 0} onRefresh={catalog.reload} onEndReached={catalog.more} onEndReachedThreshold={0.6}
        ListHeaderComponent={<View style={{ gap: 8 }}><Notice message={catalog.error} onRetry={catalog.reload} />
          {!catalog.error && !(catalog.loading && !catalog.novels.length) && <Txt kind="small" muted>{[`${catalog.total.toLocaleString('vi-VN')} truyện`, ...active, `xếp theo ${nameOf(sorts, filters.sort).toLocaleLowerCase('vi')}`].join(', ')}</Txt>}</View>}
        ListEmptyComponent={catalog.loading ? <Loading /> : catalog.error ? null : <Empty icon="search" title="Không tìm thấy truyện"><Txt muted style={{ textAlign: 'center' }}>Thử từ ngắn hơn hoặc bỏ bớt bộ lọc.</Txt>
          <Button title="Xóa bộ lọc" onPress={() => { setQuery(''); setFilters(blank); }} /></Empty>}
        ListFooterComponent={catalog.loadingMore ? <ActivityIndicator accessibilityLabel="Đang tải thêm" /> : null} />}
    </View>
    <Sheet title="Bộ lọc" visible={filtering} onClose={() => setFiltering(false)}>
      <Choices label="Sắp xếp" options={sorts} value={filters.sort as typeof sorts[number][0]} onChange={set('sort')} />
      <Choices label="Trạng thái" options={statuses} value={filters.status as typeof statuses[number][0]} onChange={set('status')} />
      <Choices label="Độ dài" options={types} value={filters.type as typeof types[number][0]} onChange={set('type')} />
      <Choices label="Thể loại" options={[['', 'Tất cả'] as const, ...genres.map(genre => [genre, genre] as const)]} value={filters.genre} onChange={set('genre')} />
      <Button kind="primary" title={`Xem ${catalog.total.toLocaleString('vi-VN')} truyện`} busy={catalog.loading} onPress={() => setFiltering(false)} />
    </Sheet>
  </Frame>;
}

/** Tìm trên máy chủ theo từng trang; chờ ngừng gõ mới hỏi, kết quả đến trễ thì bỏ. */
function useCatalog(query: string, filters: typeof blank) {
  const [state, setState] = useState({ novels: [] as Novel[], total: 0, page: 0, hasMore: false, loading: true, loadingMore: false, error: '' });
  const generation = useRef(0);
  const load = useCallback(async (page: number) => {
    const current = page === 1 ? ++generation.current : generation.current;
    setState(previous => ({ ...previous, error: '', ...(page === 1 ? { loading: true } : { loadingMore: true }) }));
    try {
      const result = await searchCatalog({ ...filters, genre: filters.genre || undefined, q: query.trim() || undefined, page, limit: 20 });
      if (current !== generation.current) return;
      setState(previous => ({ ...result, loading: false, loadingMore: false, error: '', novels: page === 1 ? result.novels : [...previous.novels, ...result.novels.filter(novel => !previous.novels.some(old => old.id === novel.id))] }));
    } catch (error) {
      if (current === generation.current) setState(previous => ({ ...previous, loading: false, loadingMore: false, error: errorMessage(error) }));
    }
  }, [query, filters]);
  useEffect(() => { const timer = setTimeout(() => void load(1), 250); return () => clearTimeout(timer); }, [load]);
  return { ...state, reload: () => void load(1), more: () => { if (state.hasMore && !state.loading && !state.loadingMore) void load(state.page + 1); } };
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6, paddingTop: 10, paddingBottom: 8 },
  body: { flex: 1, marginHorizontal: 16 },
  list: { paddingTop: 6, paddingBottom: 32 },
});
