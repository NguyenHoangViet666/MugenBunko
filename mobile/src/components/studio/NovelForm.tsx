import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { hasUploadedCover } from '../../../../shared/bunko';
import { ImageUpload } from '@/components/content/ImageUpload';
import { BunkoCover } from '@/components/novel/BunkoCover';
import { Button, Chips, Choices, Field, Notice, Sheet, TextButton, Txt } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useTask } from '@/hooks/useTask';
import api, { InputError } from '@/services/api/client';
import { getGenres } from '@/services/api/novelService';
import type { Novel } from '@/types';

const DEFAULT_COVER = '/assets/default_novel_cover.png';
const splitGenres = (genre = '') => genre.split(',').map(name => name.trim()).filter(Boolean);
type Status = 'active' | 'completed' | 'paused' | 'suspended';
const statuses = [['active', 'Đang ra'], ['completed', 'Trọn bộ'], ['paused', 'Tạm ngưng']] as const;

interface NovelFormProps { /** Không có truyện: tạo mới. */ novel?: Novel; visible: boolean; onClose: () => void; onSaved: (id: number) => void }

export function NovelForm({ visible, novel, onClose, onSaved }: NovelFormProps) {
  return <Sheet title={novel ? 'Sửa thông tin truyện' : 'Truyện mới'} visible={visible} onClose={onClose}>{visible && <Fields novel={novel} onSaved={onSaved} />}</Sheet>;
}

function Fields({ novel, onSaved }: Pick<NovelFormProps, 'novel' | 'onSaved'>) {
  const { user } = useAuth();
  const before = splitGenres(novel?.genre);
  const [genres, setGenres] = useState<string[]>([]);
  const [title, setTitle] = useState(novel?.title || '');
  const [chosen, setChosen] = useState(before);
  const [status, setStatus] = useState<Status>(!novel || !['completed', 'paused', 'suspended'].includes(novel.status) ? 'active' : novel.status as Status);
  const [type, setType] = useState<Novel['type']>(novel?.type || 'series');
  const [cover, setCover] = useState(novel && hasUploadedCover(novel.cover) ? novel.cover : DEFAULT_COVER);
  const [summary, setSummary] = useState(novel?.summary || '');
  const { busy, error, run } = useTask();
  useEffect(() => { void getGenres().then(setGenres).catch(() => {}); }, []);
  const save = () => run(async () => {
    if (!title.trim()) throw new InputError('Nhập tên truyện.');
    if (!chosen.length) throw new InputError('Chọn ít nhất một thể loại.');
    const old = new Set(before.map(name => name.toLowerCase()));
    const kept = novel ? (novel.tags || []).filter(tag => !old.has(tag.toLowerCase())) : ['light novel'];
    const body = { title: title.trim(), cover, summary, genre: chosen.join(', '), type, status, tags: [...new Set([...chosen.map(name => name.toLowerCase()), ...kept])].slice(0, 20) };
    if (novel) { await api.put(`/novels/${novel.id}`, body); onSaved(novel.id); }
    else onSaved((await api.post<{ novelId: number }>('/novels', body)).data.novelId);
  });
  return <>
    <Field label="Tên truyện" value={title} onChangeText={setTitle} maxLength={255} />
    <Chips label="Thể loại" options={[...new Set([...genres, ...before])].sort((a, b) => a.localeCompare(b, 'vi'))} value={chosen} onChange={setChosen} />
    <Field label="Tóm tắt" value={summary} onChangeText={setSummary} multiline maxLength={20000} />
    <Choices label="Độ dài" options={[['series', 'Truyện dài'], ['oneshot', 'Truyện ngắn']]} value={type} onChange={setType} />
    {status === 'suspended' ? <Txt muted>Truyện đang bị khóa.</Txt> : <Choices label="Tình trạng" options={statuses} value={status as typeof statuses[number][0]} onChange={setStatus} />}
    <View style={styles.cover}>
      <BunkoCover novel={{ id: novel?.id || 0, title: title || 'Tên truyện', cover, genre: chosen.join(', '), author: novel?.author || user?.displayname, status, type }} width={84} />
      <View style={{ flex: 1, gap: 8 }}><Txt kind="small" muted>{hasUploadedCover(cover) ? 'Đang dùng ảnh bạn tải lên.' : 'Chưa có ảnh thì app tự vẽ bìa theo thể loại.'}</Txt>
        <ImageUpload label="Tải ảnh bìa" onChange={setCover} />{hasUploadedCover(cover) && <TextButton title="Dùng bìa tự vẽ" onPress={() => setCover(DEFAULT_COVER)} />}</View>
    </View>
    <Notice message={error} />
    <Button kind="primary" title={novel ? 'Lưu thông tin' : 'Tạo truyện'} busy={busy} onPress={() => void save()} />
  </>;
}

const styles = StyleSheet.create({ cover: { flexDirection: 'row', gap: 14, alignItems: 'center' } });
