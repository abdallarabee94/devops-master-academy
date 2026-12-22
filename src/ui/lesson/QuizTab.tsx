import { router } from 'expo-router';
import { View } from 'react-native';
import type { Lesson } from '../../content/types';
import type { Part } from '../../db/repo';
import { quizSize } from '../../domain/config';
import { partDone } from '../../domain/progress';
import { useStore } from '../../state/store';
import { Btn, Card, Icon, Row, T } from '../kit';

export function QuizTab({ l, go }: { l: Lesson; go: (p: Part) => void }) {
  const { theme: { c }, t, snap, prefs } = useStore();
  const p = snap.progress.get(l.id), tries = snap.attempts.filter((a) => a.kind === 'lesson' && a.ref_id === l.id);
  return (
    <>
      <Card>
        <T w="b" size={18}>{t('اختبار الدرس', 'Lesson quiz')}</T>
        <T>{t(`${Math.min(quizSize.lesson, l.quiz.length)} أسئلة من بنك فيه ${l.quiz.length}. النجاح من ${prefs.passMark}%. لو ما نجحتش هتيجي لك أسئلة جديدة واللي غلطت فيها.`, `${Math.min(quizSize.lesson, l.quiz.length)} questions out of ${l.quiz.length}. Pass mark ${prefs.passMark}%. After a fail you get new questions and the ones you missed.`)}</T>
        {!partDone(p, 'read') ? <Row><Icon n="information-circle" color={c.warn} /><T size={14} style={{ flex: 1 }}>{t('لسه ما خلصتش قراية الدرس. تقدر تجرب، بس الأفضل تقراه الأول.', 'You have not finished reading the lesson yet.')}</T></Row> : null}
        <Btn title={tries.length ? t('اختبار جديد', 'New quiz') : t('ابدأ الاختبار', 'Start the quiz')} icon="help-circle" onPress={() => router.push({ pathname: '/quiz/[kind]/[id]', params: { kind: 'lesson', id: l.id } })} />
        {!partDone(p, 'read') ? <Btn small kind="plain" title={t('ارجع للشرح', 'Go to the lesson')} onPress={() => go('read')} /> : null}
      </Card>
      {tries.length ? <Card><T w="b">{t('محاولاتك', 'Your attempts')}</T>{tries.map((a) => <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 34 }}><Icon n={a.passed ? 'checkmark-circle' : 'close-circle'} size={20} color={a.passed ? c.ok : c.bad} /><T style={{ flex: 1 }}>{Math.round((100 * a.correct) / a.total)}% ({a.correct}/{a.total})</T><T size={12} color={c.sub}>{new Date(a.created_at).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}</T></View>)}</Card> : null}
    </>
  );
}
