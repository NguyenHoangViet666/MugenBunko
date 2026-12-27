import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStaffAction, type StaffAction } from '@/components/staff/useStaffAction';
import { Actions, Button, Choices, Empty, Facts, Field, IconButton, List, Notice, Screen, Section, Segmented, Sheet, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useResource } from '@/hooks/useResource';
import api from '@/services/api/client';
import { getGenres } from '@/services/api/novelService';
import type { Rule, SystemEvent } from '@/types';
import { confirmAction } from '@/utils/confirm';

export default function ManageScreen() {
  const { hasRole } = useAuth();
  if (!hasRole('admin')) return <Screen title="Nội dung thư viện"><Empty icon="lock" title="Chỉ dành cho quản trị viên" /></Screen>;
  return <Desk />;
}

function Desk() {
  const [tab, setTab] = useState<'events' | 'rules' | 'genres'>('events');
  const { data, loading, error, reload } = useResource(async () => {
    const [events, rules, genres] = await Promise.all([api.get<SystemEvent[]>('/events'), api.get<Rule[]>('/policies'), getGenres()]);
    return { events: events.data, rules: rules.data, genres };
  });
  const staff = useStaffAction(reload);
  return <Screen title="Nội dung thư viện" loading={loading} error={error} onRefresh={() => void reload()}>
    <Segmented label="Loại nội dung" options={[['events', 'Sự kiện'], ['rules', 'Quy định'], ['genres', 'Thể loại']]} value={tab} onChange={setTab} />
    <Notice message={staff.error} />
    {data && tab === 'events' && <Events events={data.events} staff={staff} />}
    {data && tab === 'rules' && <Rules rules={data.rules} staff={staff} />}
    {data && tab === 'genres' && <Genres genres={data.genres} staff={staff} />}
  </Screen>;
}

const eventStatuses = [['draft', 'Bản nháp'], ['active', 'Hiện trên trang chủ'], ['published', 'Đã đăng'], ['archived', 'Lưu trữ']] as const;
const eventStatus = Object.fromEntries(eventStatuses) as Record<SystemEvent['status'], string>;

function Events({ events, staff }: { events: SystemEvent[]; staff: StaffAction }) {
  const router = useRouter();
  const [editing, setEditing] = useState<SystemEvent | 'new' | null>(null);
  return <>
    <Button icon="plus" title="Sự kiện mới" onPress={() => setEditing('new')} style={{ alignSelf: 'flex-start' }} />
    {!events.length && <Empty icon="star" title="Chưa có sự kiện" />}
    <List>{events.map(event => <View key={event.id} style={{ gap: 8 }}>
      <View><Txt kind="strong">{event.title}</Txt>{!!event.description && <Txt lines={2}>{event.description}</Txt>}<Facts items={[eventStatus[event.status], event.date]} /></View>
      <Actions><Button title="Sửa" label={`Sửa ${event.title}`} onPress={() => setEditing(event)} /><Button title="Xem" label={`Xem ${event.title}`} onPress={() => router.push(`/event/${event.id}`)} />
        <Button kind="danger" title="Xóa" label={`Xóa ${event.title}`} disabled={staff.busy} onPress={() => confirmAction(`Xóa sự kiện “${event.title}”?`, 'Xóa', () => void staff.act(() => api.delete(`/events/${event.id}`), 'Đã xóa sự kiện.'))} /></Actions>
    </View>)}</List>
    <EventForm event={editing} staff={staff} onClose={() => setEditing(null)} />
  </>;
}

function EventForm({ event, staff, onClose }: { event: SystemEvent | 'new' | null; staff: StaffAction; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<SystemEvent['status']>('draft');
  useEffect(() => { const saved = event === 'new' ? null : event; setTitle(saved?.title || ''); setDescription(saved?.description || ''); setContent(saved?.content || ''); setStatus(saved?.status || 'draft'); }, [event]);
  const save = async () => {
    const body = { title: title.trim(), description: description.trim(), content, status };
    if (await staff.act(() => event === 'new' ? api.post('/events', body) : api.put(`/events/${(event as SystemEvent).id}`, body), 'Đã lưu sự kiện.')) onClose();
  };
  return <Sheet title={event === 'new' ? 'Sự kiện mới' : 'Sửa sự kiện'} visible={event !== null} onClose={onClose}>
    <Field label="Tên sự kiện" value={title} onChangeText={setTitle} maxLength={255} />
    <Field label="Thông báo ngắn" hint="Một câu hiện trên trang chủ." value={description} onChangeText={setDescription} maxLength={5000} multiline />
    <Field label="Nội dung chi tiết" hint="Dùng được thẻ HTML đơn giản như <p>, <b>, <img>." value={content} onChangeText={setContent} multiline autoCapitalize="none" style={{ minHeight: 180 }} />
    <Choices label="Tình trạng" options={eventStatuses} value={status} onChange={setStatus} />
    <Txt kind="small" muted>Trang chủ chỉ hiện một sự kiện. Bật sự kiện này thì sự kiện đang hiện nhường chỗ.</Txt>
    <Notice message={staff.error} />
    <Button kind="primary" title="Lưu sự kiện" busy={staff.busy} disabled={!title.trim() || !description.trim()} onPress={() => void save()} />
  </Sheet>;
}

function Rules({ rules, staff }: { rules: Rule[]; staff: StaffAction }) {
  const [editing, setEditing] = useState<Rule | 'new' | null>(null);
  return <>
    <Button icon="plus" title="Quy định mới" onPress={() => setEditing('new')} style={{ alignSelf: 'flex-start' }} />
    <List>{rules.map(rule => <View key={rule.id} style={{ gap: 8 }}>
      <View><Txt kind="strong">{rule.title}</Txt><Txt lines={3} muted>{rule.content}</Txt></View>
      <Actions><Button title="Sửa" label={`Sửa ${rule.title}`} onPress={() => setEditing(rule)} /><Button kind="danger" title="Xóa" label={`Xóa ${rule.title}`} disabled={staff.busy} onPress={() => confirmAction(`Xóa quy định “${rule.title}”?`, 'Xóa', () => void staff.act(() => api.delete(`/admin/rules/${rule.id}`), 'Đã xóa quy định.'))} /></Actions>
    </View>)}</List>
    <RuleForm rule={editing} nextOrder={Math.max(0, ...rules.map(rule => rule.order_index)) + 1} staff={staff} onClose={() => setEditing(null)} />
  </>;
}

function RuleForm({ rule, nextOrder, staff, onClose }: { rule: Rule | 'new' | null; nextOrder: number; staff: StaffAction; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [order, setOrder] = useState('');
  useEffect(() => { const saved = rule === 'new' ? null : rule; setTitle(saved?.title || ''); setContent(saved?.content || ''); setOrder(String(saved?.order_index ?? nextOrder)); }, [rule]);
  const save = async () => {
    const body = { title: title.trim(), content: content.trim(), orderIndex: Number(order) || 0 };
    if (await staff.act(() => rule === 'new' ? api.post('/admin/rules', body) : api.put(`/admin/rules/${(rule as Rule).id}`, body), 'Đã lưu quy định.')) onClose();
  };
  return <Sheet title={rule === 'new' ? 'Quy định mới' : 'Sửa quy định'} visible={rule !== null} onClose={onClose}>
    <Field label="Tên quy định" value={title} onChangeText={setTitle} maxLength={255} />
    <Field label="Nội dung" hint="Chữ thường. Cách nhau một dòng trống thì thành đoạn mới." value={content} onChangeText={setContent} multiline style={{ minHeight: 220 }} />
    <Field label="Thứ tự" value={order} onChangeText={setOrder} keyboardType="number-pad" maxLength={4} />
    <Notice message={staff.error} />
    <Button kind="primary" title="Lưu quy định" busy={staff.busy} disabled={!title.trim() || !content.trim()} onPress={() => void save()} />
  </Sheet>;
}

function Genres({ genres, staff }: { genres: string[]; staff: StaffAction }) {
  const [name, setName] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const merge = { fromTag: from.trim(), toTag: to.trim() };
  const add = async () => { if (await staff.act(() => api.post('/admin/genres', { name: name.trim() }), 'Đã thêm thể loại.')) setName(''); };
  const join = async () => { if (await staff.act(() => api.post('/admin/tags/merge', merge), 'Đã gộp thẻ.')) { setFrom(''); setTo(''); } };
  return <>
    <Field label="Thể loại mới" value={name} onChangeText={setName} maxLength={100} />
    <Button icon="plus" title="Thêm thể loại" disabled={staff.busy || !name.trim()} onPress={() => void add()} style={{ alignSelf: 'flex-start' }} />
    <List>{genres.map(genre => <View key={genre} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><Txt>{genre}</Txt></View>
      <IconButton icon="trash" label={`Xóa thể loại ${genre}`} disabled={staff.busy} onPress={() => confirmAction(`Xóa thể loại “${genre}”?`, 'Xóa', () => void staff.act(() => api.delete(`/admin/genres/${encodeURIComponent(genre)}`), 'Đã xóa thể loại.'), 'Truyện vẫn giữ nhãn cũ, nhưng thể loại này không còn trong bộ lọc.')} /></View>)}</List>
    <Section title="Gộp thẻ trùng nghĩa">
      <Field label="Thẻ cần gộp" placeholder="isekai" value={from} onChangeText={setFrom} autoCapitalize="none" />
      <Field label="Thẻ đích" placeholder="chuyển sinh" value={to} onChangeText={setTo} autoCapitalize="none" />
      <Button title="Gộp thẻ" disabled={staff.busy || !merge.fromTag || !merge.toTag || merge.fromTag === merge.toTag} onPress={() => confirmAction(`Thay mọi thẻ “${merge.fromTag}” bằng “${merge.toTag}”?`, 'Gộp', () => void join(), 'Không hoàn tác được.')} style={{ alignSelf: 'flex-start' }} />
    </Section>
  </>;
}
