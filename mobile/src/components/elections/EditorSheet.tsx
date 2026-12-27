import { useEffect, useState } from 'react';
import { ruleLabels, type ElectionReview, type ElectionRules } from '../../../../shared/elections';
import { Button, Check, Choices, Field, Notice, Sheet, Txt } from '@/components/ui';
import { useTask } from '@/hooks/useTask';
import api, { InputError } from '@/services/api/client';
import { confirmAction } from '@/utils/confirm';
import { parseDateInput } from '@/utils/dateInput';
import type { Editor } from './desk';

const dateHint = 'Ngày/tháng/năm giờ:phút, theo giờ trên máy này.';
const labels: Record<string, readonly [label: string, hint?: string]> = {
  title: ['Tên kỳ'], description: ['Thể lệ công khai'], nomination: ['Hạn ứng cử', dateHint], voting: ['Hạn bỏ phiếu', dateHint],
  motivation: ['Lý do ứng cử', 'Từ 30 đến 3000 ký tự.'], experience: ['Kinh nghiệm cộng đồng', 'Từ 10 đến 2000 ký tự.'], availability: ['Thời gian có thể tham gia'], scenarioAnswer: ['Trả lời tình huống', 'Từ 30 đến 4000 ký tự.'],
  nomineeUsername: ['Tên đăng nhập của người được đề cử'], comment: ['Nhận xét hội đồng', 'Từ 10 đến 3000 ký tự. Chỉ quản trị viên đọc được.'], reason: ['Lý do / nhận xét'],
  internalNote: ['Ghi chú nội bộ'], overrideReason: ['Lý do khác với đề xuất', 'Chỉ cần khi quyết định khác đề xuất, tối thiểu 30 ký tự.'], message: ['Nội dung khiếu nại'], resolution: ['Kết quả xử lý'], supplement: ['Giải trình bổ sung'],
};
const short = ['title', 'nomination', 'voting', 'nomineeUsername', 'availability'];
const criteriaNames = [['rules', 'Hiểu quy định'], ['fairness', 'Giữ công bằng'], ['evidence', 'Dựa trên bằng chứng']] as const;

interface EditorSheetProps { editor: Editor | null; scenario?: string; onClose: () => void; onSaved: (editor: Editor, data: { id?: number }) => Promise<unknown> }

export function EditorSheet(props: EditorSheetProps) {
  return <Sheet title={props.editor?.title || ''} visible={!!props.editor} onClose={props.onClose}>{props.editor && <Form {...props} editor={props.editor} />}</Sheet>;
}

function Form({ editor, scenario, onSaved }: EditorSheetProps & { editor: Editor }) {
  const [fields, setFields] = useState(editor.fields);
  const [extra, setExtra] = useState(editor.extra || {});
  const { busy, error, run } = useTask();
  useEffect(() => { setFields(editor.fields); setExtra(editor.extra || {}); }, [editor]);
  const submit = () => void run(async () => {
    const { data } = await api[editor.method](editor.path, editor.kind === 'election' ? electionBody(fields, extra.rules as ElectionRules) : { ...fields, ...extra });
    await onSaved(editor, data);
  });
  const final = ['decision', 'tenure', 'cancel'].includes(editor.kind);
  return <>
    {editor.kind === 'application' && <Txt>{`Hồ sơ được công khai khi bạn nộp. Tình huống: ${scenario}`}</Txt>}
    {Object.entries(fields).map(([key, value]) => <Field key={key} label={labels[key][0]} hint={labels[key][1]} value={value} editable={!busy} multiline={!short.includes(key)} autoCapitalize={key === 'nomineeUsername' ? 'none' : undefined} onChangeText={text => setFields(current => ({ ...current, [key]: text }))} />)}
    {editor.kind === 'election' && <RulesFields rules={extra.rules as ElectionRules} onChange={rules => setExtra({ rules })} />}
    {editor.kind === 'review' && <ReviewFields value={extra as Pick<ElectionReview, 'verdict' | 'criteria'>} onChange={setExtra} />}
    <Notice message={error} />
    <Button kind="primary" title={editor.kind === 'application' ? 'Đồng ý và nộp hồ sơ' : 'Xác nhận lưu'} busy={busy}
      onPress={() => final ? confirmAction('Xác nhận quyết định này?', 'Xác nhận', submit, 'Quyết định được ghi nhật ký. Bổ nhiệm cấp quyền kiểm duyệt ngay.') : submit()} />
  </>;
}

function electionBody(fields: Record<string, string>, rules: ElectionRules) {
  const nomination = parseDateInput(fields.nomination), voting = parseDateInput(fields.voting);
  if (!nomination || !voting) throw new InputError('Nhập hạn như 25/12/2026 20:00.');
  return { title: fields.title, description: fields.description, rules, nominationClosesAt: nomination.getTime(), votingClosesAt: voting.getTime() };
}

function RulesFields({ rules, onChange }: { rules: ElectionRules; onChange: (rules: ElectionRules) => void }) {
  return <>
    <Txt muted>Thể lệ khóa lại khi mở ứng cử.</Txt>
    {Object.entries(ruleLabels).map(([key, label]) => <Field key={key} label={label} keyboardType="number-pad" value={String(rules[key as keyof typeof ruleLabels])} onChangeText={text => onChange({ ...rules, [key]: Number(text.replace(/\D/g, '')) })} />)}
    <Check label="Bắt buộc email đã xác thực" checked={rules.requireVerifiedEmail} onChange={requireVerifiedEmail => onChange({ ...rules, requireVerifiedEmail })} />
    <Field label="Tình huống xét tuyển" multiline value={rules.scenario} onChangeText={text => onChange({ ...rules, scenario: text })} />
  </>;
}

function ReviewFields({ value, onChange }: { value: Pick<ElectionReview, 'verdict' | 'criteria'>; onChange: (value: Pick<ElectionReview, 'verdict' | 'criteria'>) => void }) {
  return <>
    {criteriaNames.map(([key, label]) => <Check key={key} label={label} checked={value.criteria[key]} onChange={checked => onChange({ ...value, criteria: { ...value.criteria, [key]: checked } })} />)}
    <Choices label="Kết luận" options={[['pass', 'Đạt'], ['fail', 'Chưa đạt'], ['abstain', 'Không tham gia']]} value={value.verdict} onChange={verdict => onChange({ ...value, verdict })} />
    <Txt kind="small" muted>Có xung đột lợi ích thì chọn không tham gia.</Txt>
  </>;
}
