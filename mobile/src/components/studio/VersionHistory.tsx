import { useEffect, useState } from 'react';
import { Pressable } from 'react-native';
import { RichContent } from '@/components/content/RichContent';
import { Actions, Button, Card, Facts, List, Loading, Notice, Sheet, Txt } from '@/components/ui';
import { useTask } from '@/hooks/useTask';
import api from '@/services/api/client';
import type { Chapter } from '@/types';
import { confirmAction } from '@/utils/confirm';
import type { ChapterDraft } from './useChapterDraft';

interface Version { id: number; title: string; wordCount: number; source: string; createdAt: string }
const sources: Record<string, string> = { autosave: 'Tự động lưu', restore: 'Khôi phục', 'before-restore': 'Trước khi khôi phục', initial: 'Bản đầu' };

interface VersionHistoryProps { visible: boolean; chapterId: number; draft: ChapterDraft; onClose: () => void; onRestored: (chapter: Chapter) => void }

export function VersionHistory({ visible, ...props }: VersionHistoryProps) {
  return <Sheet title="Lịch sử phiên bản" visible={visible} onClose={props.onClose}>{visible && <Versions {...props} />}</Sheet>;
}

function Versions({ chapterId, draft, onRestored }: Omit<VersionHistoryProps, 'visible'>) {
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [chosen, setChosen] = useState<Chapter & { versionId: number } | null>(null);
  const { busy, error, run } = useTask();
  const url = `/chapters/${chapterId}/versions`;
  useEffect(() => { void run(async () => setVersions((await api.get<Version[]>(url)).data)); }, [run, url]);
  const open = (id: number) => void run(async () => setChosen({ ...(await api.get<Chapter>(`${url}/${id}`)).data, versionId: id }));
  // Bản đang viết được gửi kèm để máy chủ cất vào lịch sử trước khi ghi đè.
  const restore = (id: number) => confirmAction('Khôi phục phiên bản này thành bản nháp?', 'Khôi phục', () => void run(async () => onRestored((await api.post<Chapter>(`${url}/${id}/restore`, { currentDraft: draft })).data)), 'Bản đang viết được cất vào lịch sử trước.');
  return <>
    <Txt kind="small" muted>Giữ 50 phiên bản gần nhất.</Txt>
    <Notice message={error} />
    {!versions && !error && <Loading />}
    {chosen && <Card><Txt kind="heading">{chosen.title}</Txt><RichContent html={chosen.content || ''} size={16} />
      <Actions><Button kind="primary" title="Khôi phục" busy={busy} disabled={!draft.title.trim() || !draft.volumeName.trim()} onPress={() => restore(chosen.versionId)} /><Button title="Đóng bản này" onPress={() => setChosen(null)} /></Actions></Card>}
    {versions && <List>{versions.map(version => <Pressable key={version.id} accessibilityRole="button" accessibilityState={{ selected: chosen?.versionId === version.id }} disabled={busy} onPress={() => open(version.id)}>
      <Txt kind="strong">{version.title}</Txt><Facts items={[new Date(version.createdAt).toLocaleString('vi-VN'), `${version.wordCount.toLocaleString('vi-VN')} từ`, sources[version.source] || 'Bạn lưu']} /></Pressable>)}</List>}
    {versions?.length === 0 && <Txt muted>Chưa có phiên bản nào. Lần lưu tới sẽ tạo phiên bản đầu tiên.</Txt>}
  </>;
}
