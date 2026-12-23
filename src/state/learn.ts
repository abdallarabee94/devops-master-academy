import { count } from '../ui/count';
import { useEffect, useMemo, useRef } from 'react';
import { lessons, path, projects, stages } from '../content';
import { dayKey } from '../db/repo';
import { badges, certificates, challenges, xp, xpLevel } from '../domain/awards';
import { allCards, dueByDay, queue } from '../domain/cards';
import { addDays } from '../domain/dates';
import { buildPlan, lessonsAhead, secondsPerCard, type PlanDay } from '../domain/plan';
import { bestStreak } from '../domain/progress';
import { nextLesson } from '../domain/path';
import { canNotify, setReminders, type Reminder } from '../native/notify';
import { useStore } from './store';

type Store = ReturnType<typeof useStore>;
export const isOff = (s: Store) => (d: Date, key: string) => s.snap.daysOff.has(key) || s.prefs.restDays.includes(d.getDay());

export function useCards() {
  const { snap } = useStore();
  return useMemo(() => {
    const today = dayKey(new Date());
    const cards = allCards(lessons, snap.progress, snap.qstats, snap.cards, snap.cardState);
    const q = queue(cards, snap.progress, snap.cardState, today);
    return { today, cards, ...q, ready: q.due.length + q.fresh.length, doneToday: snap.days.find((d) => d.day === today)?.reviews ?? 0 };
  }, [snap]);
}
/** The plan of the coming days, made again from what is left whenever anything changes. */
export function usePlan(days = 14): { days: PlanDay[]; reviewMinutes: number[] } {
  const store = useStore();
  const { snap, prefs, rules, ctx, placement } = store;
  const { ready, doneToday } = useCards();
  return useMemo(() => {
    const today = new Date(), off = isOff(store);
    const due = dueByDay(snap.cardState, dayKey(today), days);
    const mins = due.map((n, i) => Math.min(Math.round(prefs.dailyMinutes / 3), Math.ceil(((i ? n : ready + doneToday) * secondsPerCard) / 60)));
    const known = (s: (typeof stages)[number]) => !!s.area && placement[s.area]?.level === 'known';
    return { reviewMinutes: mins, days: buildPlan({ today, days, minutes: prefs.dailyMinutes, lessons, map: snap.progress, rules, isOff: off, reviewMinutes: (i) => mins[i], ahead: lessonsAhead(lessons, stages, snap.progress, rules, known, nextLesson(ctx)) }) };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap, prefs.dailyMinutes, prefs.restDays, rules, ctx, placement, ready, doneToday, days]);
}
export function useAwards() {
  const store = useStore();
  const { snap, prefs, rules } = store;
  return useMemo(() => {
    const today = new Date(), best = bestStreak(snap.days, isOff(store));
    const points = xp(snap, projects, prefs.dailyMinutes);
    return { points, ...xpLevel(points), best, badges: badges({ s: snap, ...path, rules, bestStreak: best, projects }), ...challenges({ s: snap, today, goalMinutes: prefs.dailyMinutes }), certs: certificates(snap, path.stages, path.lessons, rules) };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap, prefs.dailyMinutes, prefs.restDays, rules]);
}
/** Saves the date of each badge or challenge the first time it is reached, and says so once. */
export function useAwardWatcher() {
  const { snap, act, say, t } = useStore();
  const a = useAwards();
  const busy = useRef(false);
  useEffect(() => {
    if (busy.current) return;
    const got = [...a.badges, ...a.week, ...a.month].filter((x) => x.value >= x.goal && !snap.awards.has(x.id));
    if (!got.length) return;
    busy.current = true;
    void act((r) => r.addAwards(got.map((x) => x.id))).then((ok) => {
      if (ok) { busy.current = false; say(got.length === 1 ? t(`إنجاز جديد: ${got[0].ar}`, `New achievement: ${got[0].en}`) : t(`${got.length} إنجازات جديدة`, `${got.length} new achievements`)); }
    });
  }, [a, snap.awards, act, say, t]);
}

export interface RemindPrefs { on: boolean; time: string; lesson: boolean; review: boolean; weekly: boolean }
const at = (d: Date, time: string) => { const [h, m] = time.split(':').map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime(); };
/** What the phone should say in the next 30 days, from the plan as it stands now. */
export function planReminders(o: { r: RemindPrefs; plan: PlanDay[]; due: number[]; now: number; openProject?: string; studiedToday: boolean; t: Store['t'] }): Reminder[] {
  const { r, t } = o, out: Reminder[] = [];
  if (!r.on) return out;
  // The list is made again each time the app is used. So whenever one of these rings, nothing was studied since:
  // the lesson is still the one waiting now, and the cards have been piling up.
  const task = o.plan.flatMap((d) => d.tasks).find((x) => !x.done);
  let cards = 0;
  for (let i = 0; i < 30; i++) {
    const day = o.plan[i], date = day?.date ?? addDays(o.plan[0].date, i), when = at(date, r.time);
    cards += o.due[i] ?? 0;
    if (day?.off || when <= o.now || (i === 0 && o.studiedToday)) continue;
    const lines: string[] = [];
    if (r.lesson && task) lines.push(t(`عليك درس: ${task.lesson.title}.`, `Next lesson: ${task.lesson.en}.`));
    if (r.review && cards) lines.push(t(`عندك ${count(cards, 'card')} مراجعة.`, `${cards} cards to review.`));
    if (o.openProject && i % 3 === 2) lines.push(t(`مشروعك المفتوح: ${o.openProject}.`, `Your open project: ${o.openProject}.`));
    if (!lines.length && !r.lesson) continue; // only reviews were asked for and none are due
    if (!lines.length) lines.push(t('خطتك مستنياك. افتح التطبيق وكمل من مكانك.', 'Your plan is ready. Open the app and carry on.'));
    out.push({ id: 1, at: when, title: t('ميعاد المذاكرة', 'Time to study'), body: lines.join(' '), path: r.lesson ? '/plan' : '/review' });
  }
  if (r.weekly) for (let i = 0; i < 30; i++) { const d = addDays(o.plan[0].date, i), when = at(d, r.time) + 60_000; if (d.getDay() === 5 && when > o.now) out.push({ id: 2, at: when, title: t('تقرير الأسبوع', 'Your week'), body: t('شوف ذاكرت قد إيه الأسبوع ده وإيه اللي جاي.', 'See what you did this week and what comes next.'), path: '/progress' }); }
  return out;
}
export function useReminderSync() {
  const { snap, prefs, t } = useStore();
  const { days } = usePlan(30);
  const { fresh } = useCards(), newCards = fresh.length;
  const last = useRef('');
  useEffect(() => {
    if (!canNotify) return;
    const id = setTimeout(() => {
      const today = days[0].key, d = snap.days.find((x) => x.day === today);
      const open = [...snap.projects.values()].find((p) => !p.done_at);
      const list = planReminders({ r: prefs.remind, plan: days, due: dueByDay(snap.cardState, today, 30).map((n, i) => (i ? n : n + newCards)), now: Date.now(), studiedToday: !!d && d.seconds >= prefs.dailyMinutes * 60, openProject: open ? projects.find((p) => p.id === open.project_id)?.title : undefined, t });
      const s = JSON.stringify(list);
      if (s !== last.current) { last.current = s; try { setReminders(list); } catch { /* the phone keeps the list it had */ } }
    }, 800);
    return () => clearTimeout(id);
  }, [days, snap, newCards, prefs.remind, prefs.dailyMinutes, t]);
}
