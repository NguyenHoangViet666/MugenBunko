import { useState } from 'react';
import { View } from 'react-native';
import { Actions, Button, Field, Notice } from '@/components/ui';
import { useTask } from '@/hooks/useTask';

interface ComposerProps { label: string; submit: string; initial?: string; minLength?: number; autoFocus?: boolean; onSubmit: (text: string) => Promise<unknown>; onCancel?: () => void }

/** Ô viết bình luận hoặc trả lời. Gửi lỗi thì chữ vẫn còn nguyên. */
export function Composer({ label, submit, initial = '', minLength = 1, autoFocus, onSubmit, onCancel }: ComposerProps) {
  const [text, setText] = useState(initial);
  const { busy, error, run } = useTask();
  const length = text.trim().length;
  const send = () => run(async () => { await onSubmit(text.trim()); setText(''); });
  return <View style={{ gap: 8 }}>
    <Field label={label} value={text} onChangeText={setText} multiline maxLength={5000} autoFocus={autoFocus} style={{ minHeight: 84 }} hint={length > 0 && length < minLength ? `Cần ít nhất ${minLength} ký tự.` : undefined} />
    <Notice message={error} />
    <Actions><Button title={submit} busy={busy} disabled={length < minLength} onPress={() => void send()} />{onCancel && <Button title="Hủy" disabled={busy} onPress={onCancel} />}</Actions>
  </View>;
}
