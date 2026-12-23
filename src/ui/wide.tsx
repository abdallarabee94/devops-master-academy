import { router, usePathname, type Href } from 'expo-router';
import { Children, type ReactNode } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useStore } from '../state/store';
import { Icon, T, type IconName } from './kit';

/** A laptop or a big tablet: the menu stays at the side and cards sit next to each other. */
export const useWide = () => useWindowDimensions().width >= 900;

const groups: [string, string, [IconName, string, string, string][]][] = [
  ['', '', [
    ['home', 'الرئيسية', 'Home', '/'],
    ['map', 'المسار', 'Roadmap', '/roadmap'],
    ['flask', 'Labs', 'Labs', '/labs'],
    ['calendar', 'خطتي', 'My plan', '/plan'],
    ['albums', 'المراجعة', 'Review', '/review'],
    ['stats-chart', 'تقدمي', 'Progress', '/progress'],
  ]],
  ['أدواتك', 'Your tools', [
    ['search', 'بحث', 'Search', '/search'],
    ['terminal', 'الأوامر والمصطلحات', 'Commands and terms', '/library'],
    ['document-text', 'ملاحظاتي', 'My notes', '/notes'],
    ['star', 'المفضلة', 'Favourites', '/favorites'],
  ]],
  ['الشغل', 'Career', [
    ['rocket', 'المشاريع', 'Projects', '/projects'],
    ['briefcase', 'Career & Portfolio', 'Career & Portfolio', '/career'],
    ['chatbubbles', 'المقابلات', 'Interviews', '/interview'],
    ['trophy', 'الإنجازات', 'Achievements', '/achievements'],
  ]],
  ['', '', [
    ['create', 'إدارة المحتوى', 'Manage content', '/content'],
    ['settings', 'الإعدادات', 'Settings', '/settings'],
    ['grid', 'كل الصفحات', 'All pages', '/more'],
  ]],
];
export function SideMenu() {
  const { theme: { c }, t } = useStore();
  const at = usePathname();
  const on = (p: string) => (p === '/' ? at === '/' : at === p || at.startsWith(p + '/') || (p === '/roadmap' && /^\/(stage|lesson|quiz)\//.test(at)) || (p === '/projects' && at.startsWith('/project/')));
  return (
    <View role="navigation" aria-label={t('القايمة الرئيسية', 'Main menu')} style={{ width: 236, backgroundColor: c.card, borderEndWidth: 1, borderColor: c.line }}>
      <ScrollView contentContainerStyle={{ padding: 12, gap: 2 }}>
        <T w="b" size={16} style={{ padding: 10 }}>DevOps Academy</T>
        {groups.map(([ar, en, items], i) => <View key={i} style={{ gap: 2 }}>
          {ar ? <T size={12} color={c.sub} style={{ paddingHorizontal: 10, paddingTop: 10 }}>{t(ar, en)}</T> : i ? <View style={{ height: 1, backgroundColor: c.line, margin: 8 }} /> : null}
          {items.map(([icon, a, b, path]) => { const cur = on(path); return (
            <Pressable key={path} accessibilityRole="link" aria-current={cur ? 'page' : undefined} onPress={() => (at === path ? undefined : router.navigate(path as Href))}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, minHeight: 38, borderRadius: 11, backgroundColor: cur ? c.soft : 'transparent' }}>
              <Icon n={cur ? icon : `${icon}-outline` as IconName} size={19} color={cur ? c.accent : c.sub} />
              <T size={14} w={cur ? 'b' : 'm'} color={cur ? c.accent : c.text} numberOfLines={1} style={{ flex: 1 }}>{t(a, b)}</T>
            </Pressable>); })}
        </View>)}
      </ScrollView>
    </View>
  );
}
/** One under the other on a phone, side by side on a laptop. */
export function Columns({ children }: { children: ReactNode }) {
  const wide = useWide();
  if (!wide) return <>{children}</>;
  return <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 16 }}>{Children.map(children, (x) => <View style={{ flex: 1, minWidth: 0, gap: 12 }}>{x}</View>)}</View>;
}
/** A list of cards: one a line on a phone, two or three on a laptop. */
export function Grid({ children, min = 300 }: { children: ReactNode; min?: number }) {
  const wide = useWide();
  if (!wide) return <>{children}</>;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{Children.toArray(children).map((x, i) => <View key={i} style={{ flexGrow: 1, flexBasis: min, maxWidth: '100%' }}>{x}</View>)}</View>;
}
