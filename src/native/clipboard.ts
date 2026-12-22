import * as Clipboard from 'expo-clipboard';
export const copy = (s: string): Promise<unknown> => Clipboard.setStringAsync(s);
