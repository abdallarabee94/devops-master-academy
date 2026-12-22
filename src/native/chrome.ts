import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
/** Colours the system draws around the app. The back button is handled by the navigator here. */
export function useSystemChrome(bg: string, _dark: boolean, _accent: string) {
  useEffect(() => { void SystemUI.setBackgroundColorAsync(bg).catch(() => undefined); }, [bg]);
}
