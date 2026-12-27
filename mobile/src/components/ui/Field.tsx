import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { fonts, usePalette } from '@/theme';
import { TextButton } from './Button';
import { Txt } from './Txt';

export interface FieldProps extends TextInputProps { label: string; hint?: string }

export function Field({ label, hint, style, multiline, ...props }: FieldProps) {
  return <View style={styles.field}>
    <Txt kind="small" style={{ fontFamily: fonts.sansMedium }}>{label}</Txt>
    <Input accessibilityLabel={label} multiline={multiline} style={style} {...props} />
    {!!hint && <Txt kind="small" muted>{hint}</Txt>}
  </View>;
}

export function Input({ style, multiline, editable = true, ...props }: TextInputProps) {
  const palette = usePalette();
  const [focused, setFocused] = useState(false);
  return <TextInput placeholderTextColor={palette.muted} multiline={multiline} editable={editable} {...props}
    onFocus={event => { setFocused(true); props.onFocus?.(event); }} onBlur={event => { setFocused(false); props.onBlur?.(event); }}
    style={[styles.input, { color: palette.text, borderColor: focused ? palette.text : palette.border, backgroundColor: palette.card, opacity: editable ? 1 : 0.6 }, multiline && styles.area, style]} />;
}

export function PasswordField(props: FieldProps) {
  const [shown, setShown] = useState(false);
  return <View>
    <View style={styles.reveal}><TextButton title={shown ? 'Ẩn' : 'Hiện'} label={`${shown ? 'Ẩn' : 'Hiện'} ${props.label.toLocaleLowerCase('vi')}`} onPress={() => setShown(value => !value)} /></View>
    <Field {...props} secureTextEntry={!shown} autoCapitalize="none" autoCorrect={false} maxLength={72} />
  </View>;
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  // Chữ trong ô nhập từ 16px trở lên để iOS không tự phóng to màn hình.
  input: { minHeight: 46, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderRadius: 8, fontFamily: fonts.sans, fontSize: 16 },
  area: { minHeight: 110, textAlignVertical: 'top' },
  reveal: { position: 'absolute', right: 0, top: -9, zIndex: 1 },
});
