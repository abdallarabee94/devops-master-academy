import { Alert } from 'react-native';
export function confirm(title: string, body: string, yes: string, no: string): Promise<boolean> {
  return new Promise((ok) => Alert.alert(title, body, [{ text: no, style: 'cancel', onPress: () => ok(false) }, { text: yes, style: 'destructive', onPress: () => ok(true) }], { cancelable: true, onDismiss: () => ok(false) }));
}
