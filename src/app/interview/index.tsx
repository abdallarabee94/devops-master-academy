import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { interview } from '../../content';
import { dayKey } from '../../db/repo';
import { daysBetween, fromKey } from '../../domain/dates';
import { interviewLevel, marks, mocks, prepPlan, strength, type Level } from '../../domain/interview';
import { useStore } from '../../state/store';
import { Bar, Btn, Card, Chip, H, Icon, Row, Screen, T } from '../../ui/kit';

interface Plan { start: string; days: number; level: Level }
const levels = [['junior', 'Junior'], ['mid', 'Mid-Level'], ['senior', 'Senior']] as const;
const readPlan = (x?: string): Plan | null => { try { const p = JSON.parse(x ?? '') as Plan; return p?.start && p.days ? p : null; } catch { return null; } };

export default function Interviews() {
  const { t, theme: { c }, snap, act, rtl } = useStore();
  const m = useMemo(() => marks(snap.attempts), [snap.attempts]);
  const plan = readPlan(snap.settings.interviewPlan);
  const [lv, setLv] = useState<keyof typeof interviewLevel>(levels.find(([k]) => interviewLevel[k] === plan?.level)?.[0] ?? 'junior');
  const [n, setN] = useState(5), [off, setOff] = useState<string[]>([]), [open, setOpen] = useState(false);
  const level = interviewLevel[lv], all = strength(interview, level, m), past = mocks(snap.attempts);
  const today = dayKey(new Date());
  // The order of the plan is fixed on the day it was made, so studying does not move the days around.
  const days = useMemo(() => (plan ? prepPlan(interview, plan.level, plan.start, plan.days, new Map([...m].filter(([, x]) => x.at < fromKey(plan.start).getTime() - 12 * 3_600_000))) : []), [plan?.start, plan?.days, plan?.level]); // eslint-disable-line react-hooks/exhaustive-deps
  const left = plan ? plan.days - 1 - daysBetween(plan.start, today) : 0;
  const mockDone = (day: string) => past.some((a) => dayKey(new Date(a.created_at)) === day);
  const setPlan = (p: Plan | null) => void act((r) => r.setSetting('interviewPlan', p ? JSON.stringify(p) : ''));
  const show = (k: string) => fromKey(k).toLocaleDateString(rtl ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <Screen title={t('المقابلات', 'Interviews')}>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>{levels.map(([k, name]) => <Chip key={k} title={name} on={lv === k} onPress={() => setLv(k)} />)}</Row>
      <Card><Row><T w="b" style={{ flex: 1 }}>{t('أسئلة جاوبتها كويس', 'Answered well')}</T><T w="b">{all.ok} / {all.of}</T></Row><Bar value={all.of ? all.ok / all.of : 0} />
        <T size={13} color={c.sub}>{t('أنت اللي بتقيم نفسك بعد ما تشوف الإجابة، فالرقم صادق على قد صدقك.', 'You mark yourself after seeing the answer, so the number is as honest as you are.')}</T></Card>

      <H icon="mic">{t('مقابلة تجريبية', 'Mock interview')}</H>
      <Card style={{ gap: 12 }}>
        <T>{t('سؤال ورا سؤال زي الحقيقي. جاوب بصوت عالي أو اكتب، وبعدها شوف الإجابة النموذجية وعلم على اللي قلته.', 'One question after another. Answer aloud or in writing, then see the model answer and tick what you said.')}</T>
        <Row style={{ flexWrap: 'wrap', gap: 6 }}>{[5, 10, 15].map((x) => <Chip key={x} title={t(`${x} أسئلة`.replace('15 أسئلة', '15 سؤال'), `${x} questions`)} on={n === x} onPress={() => setN(x)} />)}</Row>
        <Btn small kind="plain" icon={open ? 'chevron-up' : 'chevron-down'} title={off.length ? t(`المجالات: ${interview.length - off.length} من ${interview.length}`, `Areas: ${interview.length - off.length} of ${interview.length}`) : t('كل المجالات', 'All areas')} onPress={() => setOpen(!open)} />
        {open ? <Row style={{ flexWrap: 'wrap', gap: 6 }}>{interview.map((a) => { const on = !off.includes(a.id); return <Chip key={a.id} title={t(a.ar, a.en)} on={on} onPress={() => setOff(on ? (off.length < interview.length - 1 ? [...off, a.id] : off) : off.filter((x) => x !== a.id))} />; })}</Row> : null}
        <Btn icon="play" title={t('ابدأ المقابلة', 'Start the interview')} onPress={() => router.push({ pathname: '/mock/[id]', params: { id: 'new', level: String(level), n: String(n), off: off.join(',') } })} />
      </Card>
      {past.length ? <><H icon="time">{t('مقابلاتك اللي فاتت', 'Past interviews')}</H><Card style={{ gap: 12 }}>{past.slice(0, 8).map((a) => (
        <Row key={a.id}><View style={{ flex: 1 }}><T w="m">{show(dayKey(new Date(a.created_at)))}</T><T size={12} color={c.sub}>{t(`${a.correct} كويسين من ${a.total}`, `${a.correct} good of ${a.total}`)} · {a.ref_id === 'mock-3' ? 'Senior' : a.ref_id === 'mock-2' ? 'Mid-Level' : 'Junior'}</T></View><Btn small kind="soft" title={t('راجعها', 'Review')} onPress={() => router.push({ pathname: '/mock/[id]', params: { id: String(a.id) } })} /></Row>))}</Card></> : null}

      <H icon="calendar">{t('خطة التحضير', 'Preparation plan')}</H>
      {plan ? <Card style={{ gap: 10 }}>
        <T w="b">{left > 0 ? t(`فاضل ${left === 1 ? 'يوم' : left === 2 ? 'يومين' : left < 11 ? `${left} أيام` : `${left} يوم`} على المقابلة`, `${left} days left`) : left === 0 ? t('المقابلة النهاردة. نام كويس وابدأ بـ "كلمني عن نفسك".', 'The interview is today.') : t('ميعاد الخطة عدى. لو عندك مقابلة تانية اعمل خطة جديدة.', 'This plan is over. Make a new one for the next interview.')}</T>
        {days.map((d) => { const got = strength(d.areas, plan.level, m), ok = (!d.areas.length || got.asked === got.of) && (!d.mock || mockDone(d.day)); return (
          <Row key={d.day} style={{ alignItems: 'flex-start', opacity: d.day < today && !ok ? 0.75 : 1 }}><Icon n={ok ? 'checkmark-circle' : d.day === today ? 'radio-button-on' : 'ellipse-outline'} size={20} color={ok ? c.ok : d.day === today ? c.accent : c.sub} />
            <View style={{ flex: 1, gap: 6 }}><T size={13} w={d.day === today ? 'b' : 'r'} color={d.day === today ? c.accent : c.sub}>{show(d.day)}</T>
              <Row style={{ flexWrap: 'wrap', gap: 6 }}>{d.areas.map((a) => <Chip key={a.id} title={t(a.ar, a.en)} onPress={() => router.push({ pathname: '/interview/[area]', params: { area: a.id, level: String(plan.level) } })} />)}{d.mock ? <Chip icon="mic" title={t('مقابلة تجريبية', 'Mock interview')} /> : null}</Row></View></Row>); })}
        <Btn small kind="plain" icon="trash" title={t('امسح الخطة', 'Remove the plan')} onPress={() => setPlan(null)} />
      </Card> : <Card><T>{t(`المقابلة بعد قد إيه؟ هنقسم المجالات على الأيام لمستوى ${levels.find(([k]) => k === lv)![1]}، والأضعف عندك الأول.`, 'When is the interview? The areas are spread over the days, your weakest first.')}</T>
        <Row style={{ flexWrap: 'wrap', gap: 6 }}>{([[3, '3 أيام', '3 days'], [7, 'أسبوع', 'A week'], [14, 'أسبوعين', '2 weeks'], [30, 'شهر', 'A month']] as const).map(([d, ar, en]) => <Chip key={d} title={t(ar, en)} onPress={() => setPlan({ start: today, days: d, level })} />)}</Row></Card>}

      <H icon="help-circle">{t('الأسئلة', 'Questions')}</H>
      {interview.map((a) => { const s = strength([a], level, m); return s.of ? (
        <Card key={a.id} onPress={() => router.push({ pathname: '/interview/[area]', params: { area: a.id, level: String(level) } })}><Row><T w="b" style={{ flex: 1 }}>{t(a.ar, a.en)}</T><T size={13} color={c.sub}>{s.ok} / {s.of}</T></Row><Bar value={s.ok / s.of} h={6} /></Card>) : null; })}
    </Screen>);
}
