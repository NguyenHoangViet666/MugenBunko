import { StyleSheet, View } from 'react-native';
import { passwordChecks } from '../../../../shared/passwordPolicy';
import { Icon, PasswordField, Txt, usePalette } from '@/components/ui';

/** Mật khẩu mới và ô nhập lại, kèm các điều kiện đã đạt hay chưa. */
export function NewPasswordFields({ password, confirm, onPassword, onConfirm, label = 'Mật khẩu mới' }: { password: string; confirm: string; onPassword: (value: string) => void; onConfirm: (value: string) => void; label?: string }) {
  const palette = usePalette();
  return <>
    <PasswordField label={label} value={password} onChangeText={onPassword} autoComplete="new-password" textContentType="newPassword" />
    <View style={styles.checks}>{passwordChecks(password).map(({ label: rule, valid }) => <View key={rule} accessible accessibilityLabel={`${rule}: ${valid ? 'đạt' : 'chưa đạt'}`} style={styles.check}>
      <Icon name={valid ? 'check' : 'close'} size={14} color={valid ? palette.text : palette.muted} /><Txt kind="small" muted={!valid}>{rule}</Txt>
    </View>)}</View>
    <PasswordField label={`Nhập lại ${label.toLocaleLowerCase('vi')}`} value={confirm} onChangeText={onConfirm} autoComplete="new-password" textContentType="newPassword" />
  </>;
}

const styles = StyleSheet.create({ checks: { gap: 4 }, check: { flexDirection: 'row', alignItems: 'center', gap: 8 } });
