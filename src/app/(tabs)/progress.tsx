import { count } from '../../ui/count';
import { router } from 'expo-router';
import { View } from 'react-native';
import { lessons, stages } from '../../content';
import { fullExamFrom, quizSize } from '../../domain/config';
import { lastDays, showPct } from '../../domain/progress';
import { duration, etaText, useStats } from '../../state/derived';
import { useStore } from '../../state/store';
import { Bar, Btn, Card, Empty, H, Icon, Ring, Row, Screen, T } from '../../ui/kit';

export default function Progress() {
  const { theme: { c }, t, snap, prefs } = useStore();
  const s = useStats();
  const full = snap.attempts.find((a) => a.kind === 'full');
  const week = lastDays(snap.days, s.today, 7), max = Math.max(prefs.dailyMinutes * 60, ...week.map((d) => d.seconds));
  const Line = ({ a, b }: { a: string; b: string }) => <Row><T style={{ flex: 1 }} color={c.sub}>{a}</T><T w="b">{b}</T></Row>;
  const names = t('حد,اتنين,تلات,أربع,خميس,جمعة,سبت', 'Sun,Mon,Tue,Wed,Thu,Fri,Sat').split(',');
  return (
    <Screen title={t('تقدمي', 'My progress')} back={false}>
      <Card><Row style={{ gap: 16 }}><Ring value={s.overall} color={c.accent} track={c.raised}><T w="b" size={22} center>{showPct(s.overall)}%</T></Ring><View style={{ flex: 1 }}><T w="b" size={18}>{t(s.level.ar, s.level.en)}</T>{s.levelNext ? <T size={13} color={c.sub}>{t(`المستوى الجاي: ${s.levelNext.ar}`, `Next: ${s.levelNext.en}`)}</T> : null}</View></Row></Card>
      <H icon="calendar">{t('آخر 7 أيام', 'Last 7 days')}</H>
      <Card>
        <View style={{ flexDirection: 'row', height: 130, alignItems: 'flex-end', gap: 6 }} accessible accessibilityLabel={week.map((d) => `${names[d.date.getDay()]}: ${duration(d.seconds, t)}`).join(', ')}>
          {week.map((d, i) => <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <T size={10} color={c.sub} center>{d.seconds >= 60 ? Math.floor(d.seconds / 60) : ''}</T>
            <View style={{ width: '70%', height: Math.max(3, (d.seconds / max) * 78), borderRadius: 6, backgroundColor: d.seconds >= prefs.dailyMinutes * 60 ? c.ok : d.seconds > 0 ? c.accent : c.line }} />
            <T size={10} color={i === 6 ? c.accent : c.sub} w={i === 6 ? 'b' : 'r'} center numberOfLines={1}>{names[d.date.getDay()]}</T></View>)}
        </View>
        <T size={12} color={c.sub}>{t(`بالدقايق. الأخضر يعني وصلت لهدفك (${count(prefs.dailyMinutes, 'minute')}).`, `In minutes. Green means you reached your goal (${prefs.dailyMinutes} min).`)}</T>
      </Card>
      <H icon="stats-chart">{t('بالأرقام', 'In numbers')}</H>
      <Card>
        <Line a={t('دروس خلصت', 'Lessons finished')} b={`${s.done.length}`} />
        <Line a={t('دروس مكتوبة فاضلة', 'Written lessons left')} b={`${lessons.length - s.done.length}`} />
        <Line a={t('Labs خلصت', 'Labs finished')} b={`${s.labs}`} />
        <Line a={t('اختبارات دروس نجحت فيها', 'Lesson quizzes passed')} b={`${s.quizzes}`} />
        <Line a={t('محاولات الاختبارات', 'Quiz attempts')} b={`${s.tests.length}`} />
        <Line a={t('متوسط درجاتك', 'Average score')} b={s.avgScore === null ? '—' : `${Math.round(s.avgScore * 100)}%`} />
        <Line a={t('فيديوهات شفتها', 'Videos watched')} b={`${s.videosDone}`} />
        <Line a={t('مشاريع خلصت', 'Projects finished')} b={`${s.projects}`} />
        <Line a={t('وقت الدراسة', 'Study time')} b={duration(s.seconds, t)} />
        <Line a={t('أيام متتالية', 'Day streak')} b={`${s.streak}`} />
      </Card>
      <Card><Row><Icon n="ribbon" color={c.accent} /><T w="b" style={{ flex: 1 }}>{t('الامتحان الشامل', 'Full exam')}</T>{full ? <T w="b" color={full.passed ? c.ok : c.bad}>{Math.round((100 * full.correct) / full.total)}%</T> : null}</Row>
        <T size={13} color={c.sub}>{s.done.length >= fullExamFrom ? t(`${quizSize.full} سؤال من كل الدروس اللي خلصتها.`, `${quizSize.full} questions from every lesson you finished.`) : t(`بيفتح بعد ${fullExamFrom} دروس. خلصت ${s.done.length}.`, `Opens after ${fullExamFrom} lessons. You finished ${s.done.length}.`)}</T>
        <Btn small kind="soft" disabled={s.done.length < fullExamFrom} title={t('ابدأ الامتحان', 'Start the exam')} onPress={() => router.push({ pathname: '/quiz/[kind]/[id]', params: { kind: 'full', id: 'all' } })} /></Card>
      <H icon="map">{t('المراحل', 'Stages')}</H>
      <Card style={{ gap: 12 }}>{stages.map((x) => { const p = s.pct.get(x.id) ?? 0; return <View key={x.id} style={{ gap: 4 }}><Row><T size={14} style={{ flex: 1 }}>{t(x.ar, x.en)}</T><T size={13} w="b" color={p ? c.text : c.sub}>{showPct(p)}%</T></Row><Bar value={p} color={p >= 0.99999 ? c.ok : undefined} /></View>; })}</Card>
      <H icon="flag">{t('فاضل قد إيه؟', 'How much is left?')}</H>
      <Card><Line a="Junior DevOps Engineer" b={etaText(s.hoursJunior, s.pace.minutes, t)} /><Line a="Professional DevOps Engineer" b={etaText(s.hoursAll, s.pace.minutes, t)} />
        <T size={12} color={c.sub}>{s.pace.measured ? t(`على متوسطك الحقيقي: ${count(Math.round(s.pace.minutes), 'minute')} في اليوم.`, `At your real pace of ${Math.round(s.pace.minutes)} min a day.`) : t(`على هدفك: ${count(prefs.dailyMinutes, 'minute')} في اليوم. تقدير تقريبي.`, `At your goal of ${prefs.dailyMinutes} min a day. A rough estimate.`)}</T></Card>
      <H icon="analytics">{t('نقاط القوة والضعف', 'Strengths and weak areas')}</H>
      {!s.strong.length && !s.weak.length ? <Empty icon="analytics" title={t('لسه بدري', 'Too early')} body={t('هتظهر من نتايج اختباراتك.', 'They appear from your quiz results.')} /> : <Card>
        {s.strong.map((x) => <Row key={x.stage.id}><Icon n="trending-up" color={c.ok} /><T style={{ flex: 1 }}>{t(x.stage.ar, x.stage.en)}</T><T w="b" color={c.ok}>{Math.round((100 * x.right) / x.total)}%</T></Row>)}
        {s.weak.slice(0, 6).map((x) => <Row key={x.lesson.id}><Icon n="alert-circle" color={c.warn} /><T style={{ flex: 1 }}>{t(x.lesson.title, x.lesson.en)}</T><T size={13} color={c.sub}>{t(`${x.n} غلط`, `${x.n} wrong`)}</T></Row>)}</Card>}
    </Screen>);
}
