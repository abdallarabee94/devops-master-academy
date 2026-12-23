import { count } from '../../ui/count';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { career, lessons, path, projectById, stages } from '../../content';
import { secondsPerCard } from '../../domain/plan';
import { showPct, lastDays } from '../../domain/progress';
import { readiness } from '../../domain/readiness';
import { useAwards, useCards, usePlan } from '../../state/learn';
import { duration, etaText, nextPart, useStats } from '../../state/derived';
import { useStore } from '../../state/store';
import { PlanTasks } from '../../ui/PlanTasks';
import { Columns } from '../../ui/wide';
import { Bar, Btn, Card, H, Icon, IconBtn, Ring, Row, Screen, T, type IconName } from '../../ui/kit';

export default function Home() {
  const store = useStore();
  const { theme: { c }, t, snap, prefs, placement } = store;
  const top = useSafeAreaInsets().top;
  const s = useStats();
  const todaySec = lastDays(snap.days, s.today, 1)[0].seconds;
  const part = s.next ? nextPart(s.next, store) : null;
  const { days } = usePlan(), today = days[0], { ready } = useCards(), a = useAwards();
  const junior = useMemo(() => readiness({ ...career[0], projects: career[0].projects.filter((p) => projectById.has(p)) }, path.stages, path.lessons, snap).total, [snap]);
  const go = () => s.next && router.push({ pathname: '/lesson/[id]', params: { id: s.next.id, part: part ?? 'read' } });
  const fresh = snap.progress.size === 0;
  return (
    <Screen header={<View style={{ paddingTop: top + 8, paddingHorizontal: 16, paddingBottom: 4, flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ flex: 1 }}><T w="b" size={20}>DevOps Master Academy</T></View>
      <IconBtn n="search" label={t('بحث', 'Search')} onPress={() => router.push('/search')} />
    </View>} grid>
      <Columns><>
      <View style={{ backgroundColor: c.hero, borderRadius: 22, padding: 18, gap: 14 }}>
        <Row style={{ gap: 16 }}>
          <Ring value={s.overall} size={104} color="#3FD0C4" track="#2A3A6B"><T w="b" size={24} color={c.heroText} center>{showPct(s.overall)}%</T></Ring>
          <View style={{ flex: 1 }}>
            <T size={13} color={c.heroSub}>{t('تقدمك في المسار كله', 'Your overall progress')}</T>
            <T w="b" size={19} color={c.heroText}>{t(s.level.ar, s.level.en)}</T>
            {s.levelNext ? <T size={13} color={c.heroSub}>{t(`المستوى الجاي: ${s.levelNext.ar}`, `Next level: ${s.levelNext.en}`)}</T> : null}
          </View>
        </Row>
        {s.next ? <Btn title={fresh ? t('ابدأ أول درس', 'Start the first lesson') : t('كمل التعلم', 'Continue learning')} icon="play" onPress={go} /> : null}
      </View>

      <Row><View style={{ flex: 1 }}><H icon="today">{t('خطة النهاردة', "Today's plan")}</H></View><Btn small kind="plain" title={t('التقويم', 'Calendar')} onPress={() => router.push('/plan')} /></Row>
      <Card style={{ gap: 4 }}>
        {today.off ? <T w="m">{t('النهاردة راحة. ارجع بكرة على مهلك.', 'A day off today.')}</T> : <>
          {ready ? <Pressable accessibilityRole="button" onPress={() => router.push('/review')}><Row style={{ minHeight: 46 }}><Icon n="albums" color={c.accent} /><T w="m" style={{ flex: 1 }}>{t(`مراجعة ${count(ready, 'card')}`, `Review ${ready} cards`)}</T><T size={13} color={c.sub}>{duration(Math.max(60, ready * secondsPerCard), t)}</T></Row></Pressable> : null}
          <PlanTasks day={today} live />
          {!ready && today.tasks.every((x) => x.done) ? <T w="b" color={c.ok}>{s.next ? t('خلصت خطة النهاردة. اللي زيادة مكسب.', 'Today is finished. Anything more is a bonus.') : t('خلصت كل الدروس المكتوبة لحد دلوقتي. الجاي بينزل مع التحديثات.', 'You finished every lesson written so far. More come with updates.')}</T> : null}
        </>}
      </Card>
      <Card>
        <Row><Icon n="time" color={c.accent} /><T w="m" style={{ flex: 1 }}>{t('هدف اليوم', 'Daily goal')}</T><T size={13} color={c.sub}>{duration(todaySec, t)} / {duration(prefs.dailyMinutes * 60, t)}</T></Row>
        <Bar value={todaySec / 60 / prefs.dailyMinutes} color={todaySec / 60 >= prefs.dailyMinutes ? c.ok : c.accent} />
      </Card>

      </><>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat icon="flame" value={String(s.streak)} label={t('أيام متتالية', 'Day streak')} />
        <Stat icon="hourglass" value={duration(s.seconds, t)} label={t('وقت الدراسة', 'Study time')} />
        <Stat icon="book" value={`${s.done.length} / ${lessons.length}`} label={t('دروس خلصت', 'Lessons done')} />
        <Stat icon="flask" value={`${s.labs} / ${lessons.length}`} label={t('Labs خلصت', 'Labs done')} />
        <Stat icon="school" value={s.avgScore === null ? '—' : `${Math.round(s.avgScore * 100)}%`} label={t('متوسط الاختبارات', 'Average score')} />
        <Stat icon="rocket" value={String(s.projects)} label={t('مشاريع خلصت', 'Projects done')} />
      </View>
      <Card onPress={() => router.push('/achievements')}><Row><Icon n="trophy" color={c.warn} size={26} /><View style={{ flex: 1, gap: 4 }}><Row><T w="b" style={{ flex: 1 }}>{t(`مستوى ${a.level}`, `Level ${a.level}`)}</T><T size={13} color={c.sub}>{a.points} XP</T></Row><Bar value={a.into / a.need} h={6} /><T size={12} color={c.sub}>{t(`${a.badges.filter((b) => b.value >= b.goal).length} شارة، و ${count(a.certs.filter((x) => x.ready).length, 'cert')}`, `${a.badges.filter((b) => b.value >= b.goal).length} badges, ${a.certs.filter((x) => x.ready).length} certificates`)}</T></View></Row></Card>
      <Card onPress={() => router.push('/career')}><Row><Icon n="briefcase" color={c.accent} size={26} /><View style={{ flex: 1 }}><T w="b">{t('جاهزيتك لـ Junior DevOps', 'Junior DevOps readiness')}</T><T size={12} color={c.sub}>{t('من الـ Labs والاختبارات والمشاريع', 'From labs, quizzes and projects')}</T></View><T w="b" size={18} color={c.accent}>{showPct(junior)}%</T></Row></Card>

      {s.weak.length ? <><H icon="alert-circle">{t('محتاج مراجعة', 'Needs review')}</H>
        {s.weak.slice(0, 3).map(({ lesson: l, n }) => <Card key={l.id} onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: l.id, part: 'read' } })}><Row><View style={{ flex: 1 }}><T w="m">{t(l.title, l.en)}</T><T size={13} color={c.sub}>{t(`أسئلة آخر إجابة ليها كانت غلط: ${n}`, `Questions last answered wrong: ${n}`)}</T></View><Icon n="refresh" color={c.warn} /></Row></Card>)}</> : null}

      <H icon="flag">{t('المشوار لحد Junior DevOps', 'The way to Junior DevOps')}</H>
      <Card>
        <Row><T style={{ flex: 1 }} color={c.sub}>{t('الوقت المتوقع', 'Estimated time')}</T><T w="b">{etaText(s.hoursJunior, s.pace.minutes, t)}</T></Row>
        <T size={13} color={c.sub}>{s.pace.measured ? t(`محسوب من متوسطك الحقيقي: ${count(Math.round(s.pace.minutes), 'minute')} في اليوم.`, `Based on your real pace: ${Math.round(s.pace.minutes)} min a day.`) : t(`محسوب على هدفك: ${count(prefs.dailyMinutes, 'minute')} في اليوم. بعد 3 أيام دراسة هيتحسب من وقتك الحقيقي.`, `Based on your goal of ${prefs.dailyMinutes} min a day. After 3 study days it uses your real pace.`)}</T>
        <T size={13} color={c.sub}>{t('ساعات المراحل اللي لسه ما اتكتبتش تقدير مبدئي.', 'Hours for stages not written yet are a rough estimate.')}</T>
      </Card>
      {!Object.keys(placement).length ? <Card onPress={() => router.push('/placement')}><Row><Icon n="speedometer" color={c.accent} /><View style={{ flex: 1 }}><T w="b">{t('اختبار تحديد المستوى', 'Placement test')}</T><T size={13} color={c.sub}>{t('يعرف نقطة بدايتك ويقترح تبدأ منين.', 'Finds where you should start.')}</T></View></Row></Card> : null}
      </></Columns>
    </Screen>
  );
}
function Stat({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  const { theme: { c } } = useStore();
  return <Card style={{ flexGrow: 1, flexBasis: '45%', gap: 2 }}><Icon n={icon} color={c.accent} /><T w="b" size={18}>{value}</T><T size={13} color={c.sub}>{label}</T></Card>;
}
