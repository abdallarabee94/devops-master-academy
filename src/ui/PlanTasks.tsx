import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import type { PlanDay } from '../domain/plan';
import { duration, partName } from '../state/derived';
import { useStore } from '../state/store';
import { Icon, Row, T, type IconName } from './kit';

const icons: Record<string, IconName> = { read: 'book', video: 'play-circle', lab: 'flask', quiz: 'help-circle' };
/** One day's work. `live` makes the tasks open their lesson. */
export function PlanTasks({ day, live }: { day: PlanDay; live?: boolean }) {
  const { t, theme: { c } } = useStore();
  return <>{day.tasks.map((x) => {
    const row = <Row style={{ minHeight: live ? 46 : 32 }}><Icon n={x.done ? 'checkmark-circle' : icons[x.part]} size={live ? 22 : 17} color={x.done ? c.ok : c.accent} /><View style={{ flex: 1 }}><T w={live && !x.done ? 'm' : 'r'} size={live ? 15 : 14} color={x.done ? c.sub : c.text}>{partName(x.part, t)}: {t(x.lesson.title, x.lesson.en)}</T>{x.carried && !x.done ? <T size={12} color={c.sub}>{t('تكملة', 'continued')}</T> : null}</View><T size={13} color={c.sub}>{duration(x.minutes * 60, t)}</T></Row>;
    return live ? <Pressable key={x.lesson.id + x.part} accessibilityRole="button" onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: x.lesson.id, part: x.part } })}>{row}</Pressable> : <View key={x.lesson.id + x.part}>{row}</View>;
  })}</>;
}
