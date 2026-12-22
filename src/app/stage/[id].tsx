import { count } from '../../ui/count';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment } from 'react';
import { View } from 'react-native';
import { lessons, lessonsForTopic, lessonsOf, stageById } from '../../content';
import { lessonDone, lessonPct, showPct, stagePct } from '../../domain/progress';
import { lessonLock } from '../../domain/unlock';
import { useStore } from '../../state/store';
import { Grid } from '../../ui/wide';
import { Bar, Btn, Card, Empty, H, Icon, Row, Screen, T } from '../../ui/kit';

export default function StageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme: { c }, t, ctx, snap, rules, placement, say } = useStore();
  const st = stageById.get(id);
  if (!st) return <Screen title={t('المرحلة', 'Stage')}><Empty icon="help-circle" title={t('المرحلة دي مش موجودة', 'Stage not found')} body={t('ارجع لخريطة المسار.', 'Go back to the roadmap.')} /></Screen>;
  const own = lessonsOf(st.id), p = stagePct(st, lessons, snap.progress, rules);
  const allDone = own.length > 0 && own.every((l) => lessonDone(l, snap.progress, rules));
  const known = st.area && placement[st.area]?.level === 'known';
  const best = snap.attempts.filter((a) => a.kind === 'stage' && a.ref_id === st.id).sort((a, b) => b.correct / b.total - a.correct / a.total)[0];
  return (
    <Screen grid title={t(`${st.n}. ${st.ar}`, `${st.n}. ${st.en}`)}>
      <Card><T color={c.sub} ar>{st.desc}</T><Row><View style={{ flex: 1 }}><Bar value={p} /></View><T w="b">{showPct(p)}%</T></Row>
        <T size={13} color={c.sub}>{t(`تقدير وقت المرحلة: ${count(st.hours, 'hour')}`, `Estimated: ${st.hours} hours`)}</T>
        {known ? <T size={14} color={c.ok}>{t('عديت أسئلة المجال ده في تحديد المستوى، فكل دروسه مفتوحة تراجعها بسرعة. التقدم بيزيد بس لما تخلص الدرس.', 'You passed this area in the placement test, so all its lessons are open for a quick review.')}</T> : null}
        {st.paid ? <T size={14} color={c.warn}>{t('المرحلة دي فيها AWS و Azure. كل خطوة ممكن تكلف فلوس هيبقى قبلها تحذير وبديل محلي مجاني.', 'This stage uses AWS and Azure. Any step that can cost money will carry a warning and a free local option.')}</T> : null}
      </Card>
      {own.length === 0 ? <Empty icon="construct" title={t('الدروس لسه ما اتكتبتش', 'Lessons not written yet')} body={t('دي المواضيع اللي هتتغطى. هتنزل في تحديثات جاية من غير ما تفقد تقدمك.', 'These are the topics to come. They arrive in updates that keep your progress.')} /> : null}
      {st.courses.map((co) => {
        const mine = own.filter((l) => l.course === co.id);
        const missing = co.topics.filter((x) => !lessonsForTopic(st.id, co.id, x).length);
        return (
          <Fragment key={co.id}>
            {st.courses.length > 1 || mine.length ? <H icon="book">{st.courses.length > 1 ? t(co.ar, co.en) : t('الدروس', 'Lessons')}</H> : null}
            <Grid min={380}>{mine.map((l) => {
              const lock = lessonLock(l, ctx), pc = lessonPct(l, snap.progress, rules);
              return (
                <Card key={l.id} onPress={() => (lock.open ? router.push({ pathname: '/lesson/[id]', params: { id: l.id } }) : say(lock.need.lesson ? t(`خلص الأول: ${lock.need.lesson.title}`, `Finish first: ${lock.need.lesson.en}`) : t(`خلص الأول مرحلة: ${lock.need.stage!.ar}`, `Finish the stage first: ${lock.need.stage!.en}`)))} style={{ opacity: lock.open ? 1 : 0.65 }}>
                  <Row>
                    <Icon n={pc >= 1 ? 'checkmark-circle' : lock.open ? (pc > 0 ? 'ellipsis-horizontal-circle' : 'play-circle') : 'lock-closed'} size={26} color={pc >= 1 ? c.ok : lock.open ? c.accent : c.sub} />
                    <View style={{ flex: 1 }}><T w="m">{l.n}. {t(l.title, l.en)}</T><T size={12} color={c.sub}>{l.topics.join(' · ')}</T></View>
                    <T size={13} color={c.sub}>{showPct(pc)}%</T>
                  </Row>
                </Card>
              );
            })}</Grid>
            {missing.length ? <Card style={{ backgroundColor: c.raised }}><T w="m" color={c.sub}>{t('مواضيع لسه ما اتكتبتش', 'Topics not written yet')}</T>
              <View style={{ gap: 4 }}>{missing.map((x) => <Row key={x} style={{ gap: 8 }}><Icon n="ellipse-outline" size={11} color={c.sub} /><T size={14} color={c.sub} style={{ flex: 1 }}>{x}</T></Row>)}</View></Card> : null}
          </Fragment>
        );
      })}
      {own.length ? <Card><Row><Icon n="ribbon" color={c.accent} /><T w="b" style={{ flex: 1 }}>{t('امتحان المرحلة', 'Stage exam')}</T>{best ? <T w="b" color={best.passed ? c.ok : c.bad}>{Math.round((100 * best.correct) / best.total)}%</T> : null}</Row>
        <T size={13} color={c.sub}>{allDone || known ? t('20 سؤال من كل دروس المرحلة.', '20 questions from all the lessons of the stage.') : t('بيفتح لما تخلص كل دروس المرحلة.', 'Opens when every lesson of the stage is finished.')}</T>
        <Btn small kind="soft" disabled={!(allDone || known)} title={t('ابدأ الامتحان', 'Start the exam')} onPress={() => router.push({ pathname: '/quiz/[kind]/[id]', params: { kind: 'stage', id: st.id } })} /></Card> : null}
    </Screen>
  );
}
