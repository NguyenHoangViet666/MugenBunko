import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { categoryId, categoryName, channels, excerpt, postImages } from '../../../shared/forum';
import { timeAgo } from '../../../shared/timeAgo';
import { NewPostSheet } from '@/components/discussion/NewPostSheet';
import { Avatar, Button, Empty, Facts, Frame, IconButton, Input, Loading, Notice, Segmented, Txt, usePalette } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import api, { assetUrl, errorMessage } from '@/services/api/client';
import type { ForumPost } from '@/types';

const filters = [['', 'Tất cả'] as const, ...channels.map(({ id, name }) => [id, name] as const)];

export default function CommunityScreen() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [category, setCategory] = useState('');
  const [writing, setWriting] = useState(false);
  const posts = usePosts(query, category);
  useEffect(() => { if (q === undefined) return; setQuery(q); setSearching(true); setCategory(''); router.setParams({ q: undefined }); }, [q]);
  return <Frame edges={['top']}>
    <View style={styles.header}>
      <Txt kind="title" style={{ flex: 1 }}>Diễn đàn</Txt>
      <IconButton icon={searching ? 'close' : 'search'} label={searching ? 'Đóng tìm kiếm' : 'Tìm bài viết'} onPress={() => { setSearching(value => !value); setQuery(''); }} />
      <Button kind="primary" icon="pen" title="Viết bài" onPress={() => user ? setWriting(true) : router.push('/login')} style={{ marginRight: 10 }} />
    </View>
    {searching && <View style={styles.search}><Input accessibilityLabel="Tìm bài viết" placeholder="Tìm bài viết hoặc #thẻ" value={query} onChangeText={setQuery} autoFocus autoCorrect={false} returnKeyType="search" maxLength={100} /></View>}
    <View style={styles.channels}><Segmented label="Chuyên mục" options={filters} value={category as typeof filters[number][0]} onChange={setCategory} /></View>
    <FlatList data={posts.items} keyExtractor={post => String(post.id)} renderItem={({ item }) => <PostCard post={item} />} contentContainerStyle={styles.list}
      refreshing={posts.loading && posts.items.length > 0} onRefresh={posts.reload} onEndReached={posts.more} onEndReachedThreshold={0.6}
      ListHeaderComponent={<Notice message={posts.error} onRetry={posts.reload} />}
      ListEmptyComponent={posts.loading ? <Loading /> : posts.error ? null : <Empty icon="forum" title={query ? 'Không tìm thấy bài viết' : 'Chưa có bài viết'}>{query ? 'Thử từ khóa khác hoặc chọn mục Tất cả.' : 'Viết bài đầu tiên của chuyên mục này.'}</Empty>}
      ListFooterComponent={posts.loadingMore ? <ActivityIndicator accessibilityLabel="Đang tải thêm" /> : null} />
    <NewPostSheet visible={writing} category={category} onClose={() => setWriting(false)} onPosted={() => { setWriting(false); posts.reload(); }} />
  </Frame>;
}

function PostCard({ post }: { post: ForumPost }) {
  const router = useRouter();
  const palette = usePalette();
  // Như trên web: bài mục Spoil chỉ hiện nội dung khi người đọc chủ động mở.
  const hidden = categoryId(post.category) === 'spoil';
  const images = hidden ? [] : postImages(post);
  return <Pressable accessibilityRole="link" accessibilityLabel={post.title} onPress={() => router.push(`/post/${post.id}`)} style={({ pressed }) => [styles.post, { borderTopColor: palette.border, opacity: pressed ? 0.65 : 1 }]}>
    <View style={styles.author}><Avatar seed={post.author_avatar_seed || post.author_username} name={post.author_displayname} size={32} />
      <View style={{ flex: 1 }}><Txt kind="strong" lines={1}>{post.author_displayname || post.author_username}</Txt><Txt kind="small" muted>{`${timeAgo(post.created_at)}, ${categoryName(post.category)}`}</Txt></View></View>
    <Txt kind="heading">{post.title}</Txt>
    <Txt lines={3} muted>{hidden ? 'Bài này tiết lộ nội dung truyện. Chạm để xem.' : excerpt(post.content)}</Txt>
    {images.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{images.slice(0, 4).map(url => <Image key={url} accessible={false} source={{ uri: assetUrl(url) }} style={[styles.image, { backgroundColor: palette.groove }]} />)}</ScrollView>}
    <Facts items={[`${post.likes_count || 0} thích`, `${post.comments_count || 0} bình luận`]} />
  </Pressable>;
}

function usePosts(query: string, category: string) {
  const [state, setState] = useState({ items: [] as ForumPost[], next: '', loading: true, loadingMore: false, error: '' });
  const generation = useRef(0);
  const load = useCallback(async (page = '1') => {
    const first = page === '1', current = first ? ++generation.current : generation.current;
    setState(previous => ({ ...previous, error: '', ...(first ? { loading: true } : { loadingMore: true }) }));
    try {
      const { data, headers } = await api.get<ForumPost[]>('/forum/posts', { params: { comments: 'none', limit: 20, page, q: query.trim() || undefined, category: category || undefined } });
      if (current !== generation.current) return;
      setState(previous => ({ items: first ? data : [...previous.items, ...data.filter(post => !previous.items.some(old => old.id === post.id))], next: String(headers['x-next-page'] || ''), loading: false, loadingMore: false, error: '' }));
    } catch (error) { if (current === generation.current) setState(previous => ({ ...previous, loading: false, loadingMore: false, error: errorMessage(error) })); }
  }, [query, category]);
  // Mở lại trang thì tải lại, để số thích và bình luận khớp với bài vừa xem.
  useFocusEffect(useCallback(() => { const timer = setTimeout(() => void load(), 250); return () => clearTimeout(timer); }, [load]));
  return { ...state, reload: () => void load(), more: () => { if (state.next && !state.loading && !state.loadingMore) void load(state.next); } };
}

const styles = StyleSheet.create({
  header: { minHeight: 60, paddingLeft: 16, paddingRight: 6, flexDirection: 'row', alignItems: 'center' },
  search: { paddingHorizontal: 16, paddingBottom: 8 },
  channels: { paddingHorizontal: 16, paddingBottom: 12 },
  list: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 32 },
  post: { gap: 8, paddingVertical: 16, borderTopWidth: 1 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  image: { width: 132, height: 96, borderRadius: 4 },
});
