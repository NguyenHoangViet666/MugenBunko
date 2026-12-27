import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { SignInPrompt } from '@/components/account/AccountPage';
import { NovelRow } from '@/components/novel/NovelRow';
import { Actions, Button, Card, Check, Empty, Facts, Field, List, Notice, Screen, Sheet, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useResource } from '@/hooks/useResource';
import { useTask } from '@/hooks/useTask';
import api from '@/services/api/client';
import { searchCatalog } from '@/services/api/novelService';
import type { Novel } from '@/types';
import { confirmAction } from '@/utils/confirm';
import { authorName } from '@/utils/novel';
import { shareLink } from '@/utils/share';

interface Collection { id: number; name: string; description: string; isPublic: boolean; shareId: string; coverNovelId: number | null; novelIds: number[] }

export default function CollectionsScreen() {
  const { user } = useAuth();
  if (!user) return <Screen title="Kệ sách riêng"><SignInPrompt icon="shelf" title="Cần đăng nhập">Đăng nhập để gom truyện vào kệ và chia sẻ cho bạn bè.</SignInPrompt></Screen>;
  return <Shelves />;
}

function Shelves() {
  const { showToast } = useToast();
  const { data, loading, error, reload } = useResource(async () => (await api.get<Collection[]>('/library/collections')).data);
  const task = useTask();
  const [editing, setEditing] = useState<Collection | 'new' | null>(null);
  const [opened, setOpened] = useState<number | null>(null);
  const shelf = data?.find(item => item.id === opened);
  const remove = (item: Collection) => confirmAction(`Xóa kệ “${item.name}”?`, 'Xóa', () => void task.run(async () => { await api.delete(`/library/collections/${item.id}`); await reload(); }), 'Các truyện trong kệ không bị xóa.');
  const share = (item: Collection) => void task.run(async () => { const message = await shareLink(item.name, `/collection/${item.shareId}`); if (message) showToast(message); });
  return <Screen title="Kệ sách riêng" loading={loading} error={error} onRefresh={() => void reload()}>
    <Notice message={task.error} />
    <Button icon="plus" title="Tạo kệ sách" onPress={() => setEditing('new')} style={{ alignSelf: 'flex-start' }} />
    {data?.length === 0 && <Empty icon="shelf" title="Chưa có kệ nào">Ví dụ: “Đọc cuối tuần”, “Truyện chữa lành”.</Empty>}
    {data?.map(item => <Card key={item.id}>
      <Txt kind="heading">{item.name}</Txt>{!!item.description && <Txt>{item.description}</Txt>}<Facts items={[`${item.novelIds.length} truyện`, item.isPublic ? 'Ai có liên kết đều xem được' : 'Chỉ mình bạn xem']} />
      <Actions>
        <Button title="Xem truyện" label={`Xem truyện trong ${item.name}`} onPress={() => setOpened(item.id)} />
        <Button title="Sửa" label={`Sửa kệ ${item.name}`} onPress={() => setEditing(item)} />
        {item.isPublic && <Button icon="share" title="Chia sẻ" label={`Chia sẻ kệ ${item.name}`} onPress={() => share(item)} />}
        <Button kind="danger" title="Xóa" label={`Xóa kệ ${item.name}`} disabled={task.busy} onPress={() => remove(item)} />
      </Actions>
    </Card>)}
    <ShelfForm shelf={editing} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await reload(); }} />
    <ShelfNovels shelf={shelf} onClose={() => setOpened(null)} onChange={reload} />
  </Screen>;
}

function ShelfForm({ shelf, onClose, onSaved }: { shelf: Collection | 'new' | null; onClose: () => void; onSaved: () => Promise<unknown> }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const { busy, error, run, setError } = useTask();
  useEffect(() => {
    const saved = shelf === 'new' ? null : shelf;
    setName(saved?.name || ''); setDescription(saved?.description || ''); setIsPublic(!!saved?.isPublic); setError('');
  }, [shelf]);
  const save = () => run(async () => {
    const body = { name: name.trim(), description: description.trim(), isPublic, coverNovelId: shelf === 'new' ? null : shelf?.coverNovelId ?? null };
    if (shelf === 'new') await api.post('/library/collections', body); else await api.put(`/library/collections/${shelf!.id}`, body);
    await onSaved();
  });
  return <Sheet title={shelf === 'new' ? 'Kệ sách mới' : 'Sửa kệ sách'} visible={shelf !== null} onClose={onClose}>
    <Notice message={error} />
    <Field label="Tên kệ" value={name} onChangeText={setName} maxLength={80} />
    <Field label="Mô tả" value={description} onChangeText={setDescription} maxLength={280} multiline />
    <Check label="Cho người có liên kết xem kệ này" checked={isPublic} onChange={setIsPublic} />
    <Button kind="primary" title="Lưu kệ" busy={busy} disabled={!name.trim()} onPress={() => void save()} />
  </Sheet>;
}

function ShelfNovels({ shelf, onClose, onChange }: { shelf?: Collection; onClose: () => void; onChange: () => Promise<unknown> }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [inside, setInside] = useState<Novel[]>([]);
  const [found, setFound] = useState<Novel[] | null>(null);
  const { busy, error, run } = useTask();
  const ids = shelf?.novelIds.join(',') || '';
  useEffect(() => { setQuery(''); setFound(null); }, [shelf?.id]);
  useEffect(() => { let active = true; if (!ids) { setInside([]); return; } void loadByIds(ids).then(novels => { if (active) setInside(novels); }).catch(() => {}); return () => { active = false; }; }, [ids]);
  const search = () => run(async () => setFound((await searchCatalog({ q: query.trim(), limit: 20 })).novels));
  const toggle = (novel: Novel) => run(async () => {
    const url = `/library/collections/${shelf!.id}/novels/${novel.id}`;
    if (shelf!.novelIds.includes(novel.id)) await api.delete(url); else await api.put(url);
    await onChange();
  });
  const rows = (novels: Novel[]) => <List>{novels.map(novel => <NovelRow key={novel.id} novel={novel} title={novel.title} lines={[authorName(novel)]} onPress={() => { onClose(); router.push(`/novel/${novel.id}`); }}>
    <Button title={shelf?.novelIds.includes(novel.id) ? 'Bỏ ra' : 'Thêm'} label={`${shelf?.novelIds.includes(novel.id) ? 'Bỏ khỏi' : 'Thêm vào'} kệ: ${novel.title}`} disabled={busy} onPress={() => void toggle(novel)} /></NovelRow>)}</List>;
  return <Sheet title={shelf?.name || ''} visible={!!shelf} onClose={onClose}>
    <Notice message={error} />
    <Field label="Thêm truyện vào kệ" placeholder="Tên truyện hoặc tác giả" value={query} onChangeText={value => { setQuery(value); if (!value) setFound(null); }} returnKeyType="search" onSubmitEditing={() => { if (query.trim()) void search(); }} maxLength={100} />
    <Button icon="search" title="Tìm truyện" busy={busy} disabled={!query.trim()} onPress={() => void search()} />
    {found && (found.length ? rows(found) : <Txt muted>Không tìm thấy truyện.</Txt>)}
    {!found && (inside.length ? <View style={{ gap: 8 }}><Txt kind="heading">Trong kệ</Txt>{rows(inside)}</View> : <Txt muted>Kệ này chưa có truyện.</Txt>)}
  </Sheet>;
}

/** Danh mục chỉ nhận 30 mã mỗi lần hỏi. */
async function loadByIds(list: string): Promise<Novel[]> {
  const ids = list.split(','), groups: string[] = [];
  for (let start = 0; start < ids.length; start += 30) groups.push(ids.slice(start, start + 30).join(','));
  return (await Promise.all(groups.map(group => searchCatalog({ ids: group, limit: 30 })))).flatMap(page => page.novels);
}
