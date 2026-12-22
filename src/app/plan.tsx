import { count } from '../ui/count';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { dayKey } from '../db/repo';
import { addDays, fromKey } from '../domain/dates';
import { secondsPerCard } from '../domain/plan';
import { dueByDay } from '../domain/cards';
import { isOff, useCards, usePlan } from '../state/learn';
import { duration } from '../state/derived';
import { useStore } from '../state/store';
import { Btn, Card, Chip, H, Icon, IconBtn, Row, Screen, T } from '../ui/kit';
import { PlanTasks } from '../ui/PlanTasks';

const AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const dayNames = (t: (a: string, e: string) => string) => t('الحد,الاتنين,التلات,الأربع,الخميس,الجمعة,السبت', 'Sunday,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday').split(',');

export default function Plan() {
  const store = useStore();
  const { t, rtl, theme: { c }, snap, prefs, setPref, act } = store;
  const { days } = usePlan(42);
  const { ready, doneToday } = useCards();
  const today = days[0], off = isOff(store);
  const [month, setMonth] = useState(() => new Date(today.date.getFullYear(), today.date.getMonth(), 1, 12));
  const [sel, setSel] = useState(today.key);
  const names = dayNames(t), byKey = new Map(days.map((d, i) => [d.key, i]));
  const selI = byKey.get(sel), selDate = fromKey(sel), past = sel < today.key, studied = snap.days.find((d) => d.day === sel);
  const due = dueByDay(snap.cardState, today.key, 42);
  const start = addDays(month, -((month.getDay() + 1) % 7)); // weeks start on Saturday
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i)).filter((d, i) => i < 35 || d.getMonth() === month.getMonth() || Math.floor(i / 7) * 7 === i);
  const rows = Array.from({ length: Math.ceil(cells.length / 7) }, (_, r) => cells.slice(r * 7, r * 7 + 7)).filter((r) => r.length === 7 && r.some((d) => d.getMonth() === month.getMonth()));
  const left = today.tasks.filter((x) => !x.done);
  const move = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1, 12));
  return (
    <Screen title={t('خطتي', 'My plan')} right={<IconBtn n="notifications-outline" label={t('التذكيرات', 'Reminders')} onPress={() => router.push('/reminders')} />}>
      <H icon="today">{t('النهاردة', 'Today')}</H>
      <Card>
        {today.off ? <T w="m">{t('النهاردة راحة. الخطة اتنقلت لبكرة من غير ما يضيع حاجة.', 'Today is a day off. The work moved to tomorrow.')}</T> : <>
          {ready || doneToday ? <Pressable accessibilityRole="button" onPress={() => router.push('/review')}><Row style={{ minHeight: 46 }}><Icon n={ready ? 'albums' : 'checkmark-circle'} color={ready ? c.accent : c.ok} /><T style={{ flex: 1 }} w={ready ? 'm' : 'r'} color={ready ? c.text : c.sub}>{ready ? t(`مراجعة ${count(ready, 'card')}`, `Review ${ready} cards`) : t(`راجعت ${count(doneToday, 'card')}`, `Reviewed ${doneToday} cards`)}</T><T size={13} color={c.sub}>{ready ? duration(Math.max(60, ready * secondsPerCard), t) : ''}</T></Row></Pressable> : null}
          <PlanTasks day={today} live />
          {!left.length && !ready ? <T w="b" color={c.ok}>{today.tasks.length ? t('خلصت خطة النهاردة.', 'Today is finished.') : t('مفيش دروس مفتوحة دلوقتي.', 'No open lessons right now.')}</T> : null}
        </>}
        <Btn small kind="plain" title={today.off ? t('هذاكر النهاردة', 'I will study today') : t('مش هقدر أذاكر النهاردة', 'I can not study today')} disabled={today.off && prefs.restDays.includes(today.date.getDay()) && !snap.daysOff.has(today.key)} onPress={() => void act((r) => r.setDayOff(today.key, !snap.daysOff.has(today.key)))} />
      </Card>
      <H icon="calendar">{t('التقويم', 'Calendar')}</H>
      <Card>
        <Row><IconBtn n={rtl ? 'chevron-forward' : 'chevron-back'} label={t('الشهر اللي فات', 'Previous month')} onPress={() => move(-1)} /><T w="b" center style={{ flex: 1 }}>{t(AR[month.getMonth()], EN[month.getMonth()])} {month.getFullYear()}</T><IconBtn n={rtl ? 'chevron-back' : 'chevron-forward'} label={t('الشهر الجاي', 'Next month')} onPress={() => move(1)} /></Row>
        <View style={{ flexDirection: 'row' }}>{[6, 0, 1, 2, 3, 4, 5].map((d) => <T key={d} size={11} color={c.sub} center style={{ flex: 1 }}>{t(names[d].replace('ال', ''), names[d].slice(0, 3))}</T>)}</View>
        {rows.map((r, i) => <View key={i} style={{ flexDirection: 'row' }}>{r.map((d) => {
          const k = dayKey(d), s = snap.days.find((x) => x.day === k)?.seconds ?? 0, p = byKey.get(k), inMonth = d.getMonth() === month.getMonth();
          const goal = s >= prefs.dailyMinutes * 60, some = s >= 60, planned = p !== undefined && !days[p].off && days[p].tasks.some((x) => !x.done), rest = k >= today.key && off(d, k);
          return <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${names[d.getDay()]} ${d.getDate()}`} aria-selected={sel === k} onPress={() => setSel(k)} style={{ flex: 1, height: 46, alignItems: 'center', justifyContent: 'center', opacity: inMonth ? 1 : 0.35 }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: sel === k ? 2 : 0, borderColor: c.accent, backgroundColor: goal ? c.ok : some ? c.soft : k === today.key ? c.raised : 'transparent' }}><T size={13} w={k === today.key ? 'b' : 'r'} color={goal ? c.card : c.text} center>{d.getDate()}</T></View>
            <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: rest ? c.warn : planned ? c.accent : 'transparent' }} />
          </Pressable>; })}</View>)}
        <T size={12} color={c.sub}>{t('أخضر: وصلت لهدفك. فاتح: ذاكرت. نقطة: فيه خطة. نقطة صفرا: راحة.', 'Green: goal reached. Light: studied. Dot: planned. Yellow dot: day off.')}</T>
      </Card>
      <Card>
        <T w="b">{names[selDate.getDay()]} {selDate.getDate()} {t(AR[selDate.getMonth()], EN[selDate.getMonth()])}</T>
        {studied && studied.seconds >= 60 ? <T color={c.sub}>{t(`ذاكرت ${duration(studied.seconds, t)}`, `Studied ${duration(studied.seconds, t)}`)}{studied.reviews ? t(`، وراجعت ${count(studied.reviews, 'card')}`, `, reviewed ${studied.reviews} cards`) : ''}</T> : past ? <T color={c.sub}>{t('مفيش مذاكرة في اليوم ده.', 'No study on this day.')}</T> : null}
        {!past && selI === undefined ? <T color={c.sub}>{t('الخطة بتتعمل لـ 6 أسابيع قدام بس، عشان بتتغير مع سرعتك.', 'The plan covers the next 6 weeks only, because it follows your pace.')}</T> : null}
        {selI !== undefined ? <>{days[selI].off ? <T>{t('يوم راحة', 'Day off')}</T> : null}{selI && due[selI] && !days[selI].off ? <T size={14} color={c.sub}>{t(`مراجعة ${count(due[selI], 'card')}`, `Review ${due[selI]} cards`)}</T> : null}<PlanTasks day={days[selI]} />
          {selI > 0 && !prefs.restDays.includes(selDate.getDay()) ? <Btn small kind="soft" title={days[selI].off ? t('شيل الراحة', 'Remove the day off') : t('خليه راحة', 'Make it a day off')} onPress={() => void act((r) => r.setDayOff(sel, !days[selI].off))} /> : null}</> : null}
      </Card>
      <H icon="options">{t('ظبط الخطة', 'Adjust')}</H>
      <Card>
        <T w="m">{t('راحة كل أسبوع', 'Weekly days off')}</T>
        <Row style={{ flexWrap: 'wrap', gap: 6 }}>{[6, 0, 1, 2, 3, 4, 5].map((d) => { const on = prefs.restDays.includes(d); return <Chip key={d} title={names[d]} on={on} onPress={() => { const n = on ? prefs.restDays.filter((x) => x !== d) : [...prefs.restDays, d]; if (n.length < 7) void setPref('restDays', n); }} />; })}</Row>
        <Row><T style={{ flex: 1 }}>{t('وقت المذاكرة في اليوم', 'Study time a day')}</T><Btn small kind="plain" title={duration(prefs.dailyMinutes * 60, t)} onPress={() => router.push('/settings')} /></Row>
        <T size={13} color={c.sub}>{t('لو فاتك يوم، الشغل بيتنقل لليوم اللي بعده لوحده وتقدمك زي ما هو.', 'If you miss a day, the work moves to the next one and your progress stays.')}</T>
      </Card>
    </Screen>);
}
