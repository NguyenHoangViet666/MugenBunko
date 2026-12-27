import { Alert, Platform } from 'react-native';

/** Hỏi lại trước một việc khó quay lui. `verb` là chữ trên nút đồng ý. */
export function confirmAction(question: string, verb: string, action: () => void, detail?: string) {
  if (Platform.OS === 'web') { if (window.confirm(detail ? `${question}\n${detail}` : question)) action(); return; }
  Alert.alert(question, detail, [{ text: 'Để sau', style: 'cancel' }, { text: verb, style: 'destructive', onPress: action }]);
}
