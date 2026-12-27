import { useEffect, useState } from 'react';
import { Actions, Button, Field, Notice, Sheet, Txt } from '@/components/ui';
import { formatDateInput, parseDateInput } from '@/utils/dateInput';

const at = (days: number, hour: number) => { const date = new Date(); date.setDate(date.getDate() + days); date.setHours(hour, 0, 0, 0); return date; };
const suggestions = [['Tối nay 20:00', 0, 20], ['Sáng mai 8:00', 1, 8], ['Tối mai 20:00', 1, 20], ['Tuần sau 20:00', 7, 20]] as const;

interface ScheduleSheetProps { visible: boolean; current?: string | null; busy: boolean; error: string; needsApproval: boolean; onClose: () => void; onSubmit: (time: Date) => void }

export function ScheduleSheet({ visible, current, busy, error, needsApproval, onClose, onSubmit }: ScheduleSheetProps) {
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  useEffect(() => { if (visible) { setText(formatDateInput(current || at(1, 20))); setProblem(''); } }, [visible, current]);
  const submit = () => {
    const time = parseDateInput(text);
    if (!time) setProblem('Nhập ngày giờ như 25/12/2026 20:00.');
    else if (time.getTime() <= Date.now()) setProblem('Chọn thời gian trong tương lai.');
    else { setProblem(''); onSubmit(time); }
  };
  return <Sheet title="Hẹn giờ đăng" visible={visible} onClose={onClose}>
    <Actions>{suggestions.map(([name, days, hour]) => ({ name, time: at(days, hour) })).filter(item => item.time.getTime() > Date.now()).map(item => <Button key={item.name} title={item.name} onPress={() => setText(formatDateInput(item.time))} />)}</Actions>
    <Field label="Thời gian đăng" hint="Ngày/tháng/năm giờ:phút, theo giờ trên máy này." value={text} onChangeText={setText} maxLength={16} keyboardType="numbers-and-punctuation" />
    {needsApproval && <Txt kind="small" muted>Chương được duyệt trước, rồi tự đăng đúng giờ.</Txt>}
    <Notice message={problem || error} />
    <Button kind="primary" title="Lưu lịch đăng" busy={busy} onPress={submit} />
  </Sheet>;
}
