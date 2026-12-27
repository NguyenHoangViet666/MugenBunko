import { useState } from 'react';
import { Button, Field, Notice, Sheet } from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { useTask } from '@/hooks/useTask';
import api from '@/services/api/client';

export function ReportSheet({ commentId, onClose }: { commentId: number | null; onClose: () => void }) {
  const [reason, setReason] = useState('');
  const { showToast } = useToast();
  const { busy, error, run } = useTask();
  const send = () => run(async () => {
    await api.post(`/comments/${commentId}/report`, { reason: reason.trim() });
    setReason(''); onClose();
    showToast('Đã gửi báo cáo tới kiểm duyệt viên.');
  });
  return <Sheet title="Báo cáo bình luận" visible={commentId !== null} onClose={onClose}>
    <Notice message={error} />
    <Field label="Bình luận này vi phạm điều gì?" multiline value={reason} onChangeText={setReason} maxLength={1000} />
    <Button kind="primary" title="Gửi báo cáo" busy={busy} disabled={!reason.trim()} onPress={() => void send()} />
  </Sheet>;
}
