import { Cairo_400Regular } from '@expo-google-fonts/cairo/400Regular';
import { dirAttr, dirStyle } from '../ui/dir';
import { Cairo_600SemiBold } from '@expo-google-fonts/cairo/600SemiBold';
import { Cairo_700Bold } from '@expo-google-fonts/cairo/700Bold';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { useFonts } from 'expo-font';
import { LocaleProvider, Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useSystemChrome } from '../native/chrome';
import { StoreProvider, useStore } from '../state/store';
import { useAwardWatcher, useReminderSync } from '../state/learn';
import { touched } from '../state/study';
import { Toast } from '../ui/kit';
import { SideMenu, useWide } from '../ui/wide';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function Root() {
  const [loaded, fontError] = useFonts({ Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold, JetBrainsMono_400Regular });
  if (!loaded && !fontError) return null; // the splash screen is still up; if fonts fail the system font is used
  return <StoreProvider fallback={(e) => <Loading error={e} />}><Shell /></StoreProvider>;
}
function Loading({ error }: { error?: string }) {
  const [place] = useState(() => (globalThis as { location?: Location }).location?.href); // the router forgets it while this shows
  useEffect(() => { if (error) void SplashScreen.hideAsync(); }, [error]);
  return (
    <View style={{ flex: 1, backgroundColor: '#0F1B3D', alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12 }}>
      {error === 'other-tab' ? <>
        <Text style={{ color: '#fff', fontSize: 18, textAlign: 'center' }}>{'\u200F'}التطبيق اتفتح في تاب تاني، فالتاب ده وقف عشان تقدمك ما يتلخبطش.</Text>
        <Text accessibilityRole="button" onPress={() => place && location.replace(place)} style={{ color: '#0F1B3D', backgroundColor: '#3FD0C4', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 22, fontSize: 16 }}>كمل هنا</Text>
      </> : error ? <><Text style={{ color: '#fff', fontSize: 18, textAlign: 'center' }}>{'\u200F'}ما قدرتش أفتح بياناتك المحفوظة. بياناتك لسه على الجهاز وما اتمسحتش. اقفل التطبيق وافتحه تاني.</Text><Text selectable style={{ color: '#B9C6EA', fontSize: 13 }}>{error}</Text></> : <ActivityIndicator color="#fff" size="large" />}
    </View>
  );
}
function Shell() {
  const { theme: { c, dark }, rtl, prefs } = useStore();
  const wide = useWide(), at = usePathname();
  const menu = wide && prefs.welcomed && at !== '/welcome';
  useEffect(() => { void SplashScreen.hideAsync().catch(() => undefined); }, []);
  useAwardWatcher();
  useReminderSync();
  useSystemChrome(c.bg, dark, c.accent);
  return (
    <LocaleProvider direction={rtl ? 'rtl' : 'ltr'}>
      <View {...dirAttr(rtl ? 'rtl' : 'ltr')} style={{ flex: 1, backgroundColor: c.bg, ...dirStyle(rtl ? 'rtl' : 'ltr') }} onTouchStart={touched}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {menu ? <SideMenu /> : null}
          <View style={{ flex: 1, minWidth: 0 }}><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg, direction: rtl ? 'rtl' : 'ltr' } }} /></View>
        </View>
        <Toast />
      </View>
    </LocaleProvider>
  );
}
