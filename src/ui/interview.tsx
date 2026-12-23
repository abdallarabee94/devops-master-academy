import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { lessonById } from '../content';
import type { InterviewQ } from '../content/types';
import { useStore } from '../state/store';
import { Btn, Icon, Rich, Row, T } from './kit';

/** The model answer and the points it must cover. With onTick the points become a checklist. */
export function ModelAnswer({ q, got, onTick }: { q: InterviewQ; got?: number[]; onTick?: (i: number) => void }) {
  const { t, theme: { c } } = useStore();
  const l = lessonById.get(q.r);
  return (
    <View style={{ gap: 10 }}>
      <T size={13} w="b" color={c.accent}>{t('إجابة نموذجية', 'Model answer')}</T><Rich md={q.a} />
      <T size={13} w="b" color={c.accent}>{onTick ? t('علم على اللي قلته فعلًا', 'Tick what you really said') : t('النقط المهمة', 'Key points')}</T>
      {q.p.map((x, i) => { const on = !!got?.includes(i); const row = <Row><Icon n={got ? (on ? 'checkbox' : 'square-outline') : 'ellipse'} size={got ? 22 : 8} color={on || !got ? c.accent : c.sub} /><T style={{ flex: 1 }} ar>{x}</T></Row>;
        return onTick ? <Pressable key={x} accessibilityRole="checkbox" accessibilityLabel={x} aria-checked={on} onPress={() => onTick(i)} style={{ paddingVertical: 5 }}>{row}</Pressable> : <View key={x}>{row}</View>; })}
      {l ? <Btn small kind="plain" icon="book" title={t(`الدرس: ${l.title}`, `Lesson: ${l.en}`)} onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: l.id, part: 'read' } })} /> : null}
    </View>);
}
