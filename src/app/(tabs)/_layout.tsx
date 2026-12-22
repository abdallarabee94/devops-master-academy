import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../state/store';
import { Icon, type IconName } from '../../ui/kit';
import { font } from '../../ui/theme';
import { useWide } from '../../ui/wide';

export default function TabsLayout() {
  const { theme: { c }, t, prefs, rtl } = useStore();
  const bottom = useSafeAreaInsets().bottom, wide = useWide();
  if (!prefs.welcomed) return <Redirect href="/welcome" />;
  const tab = (title: string, icon: IconName, off: IconName) => ({ title, tabBarIcon: ({ color, focused }: { color: unknown; focused: boolean }) => <Icon n={focused ? icon : off} size={23} color={color as string} /> });
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.sub, tabBarHideOnKeyboard: true,
      sceneStyle: { backgroundColor: c.bg, direction: rtl ? 'rtl' : 'ltr' },
      tabBarStyle: wide ? { display: 'none' } : { backgroundColor: c.card, borderTopColor: c.line, height: 68 + bottom, paddingTop: 5, paddingBottom: bottom + 4, direction: rtl ? 'rtl' : 'ltr' },
      tabBarLabelStyle: { fontFamily: font.m, fontSize: 11, lineHeight: 20 },
    }}>
      <Tabs.Screen name="index" options={tab(t('الرئيسية', 'Home'), 'home', 'home-outline')} />
      <Tabs.Screen name="roadmap" options={tab(t('المسار', 'Roadmap'), 'map', 'map-outline')} />
      <Tabs.Screen name="labs" options={tab('Labs', 'flask', 'flask-outline')} />
      <Tabs.Screen name="progress" options={tab(t('تقدمي', 'Progress'), 'stats-chart', 'stats-chart-outline')} />
      <Tabs.Screen name="more" options={tab(t('المزيد', 'More'), 'grid', 'grid-outline')} />
    </Tabs>
  );
}
