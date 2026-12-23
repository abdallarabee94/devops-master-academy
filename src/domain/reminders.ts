import type { Reminder } from '../native/notify';
import { count } from '../ui/count';
import { addDays } from './dates';
import type { PlanDay } from './plan';

export interface RemindPrefs { on: boolean; time: string; lesson: boolean; review: boolean; weekly: boolean; /** Exams and projects. Lists saved before 1.13 don't have it, and mean yes. */ open?: boolean }
const at = (d: Date, time: string) => { const [h, m] = time.split(':').map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime(); };
/** What the phone should say in the next 30 days, from the plan as it stands now. */
export function planReminders(o: { r: RemindPrefs; plan: PlanDay[]; due: number[]; now: number; openProject?: string; exam?: { ar: string; en: string }; studiedToday: boolean; t: (ar: string, en: string) => string }): Reminder[] {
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
    if (r.open !== false && o.exam && i % 3 === 0) lines.push(t(`امتحان مرحلة ${o.exam.ar} جاهز ومستنيك.`, `The ${o.exam.en} exam is ready for you.`));
    if (r.open !== false && o.openProject && i % 3 === 2) lines.push(t(`مشروعك المفتوح: ${o.openProject}.`, `Your open project: ${o.openProject}.`));
    if (!lines.length && !r.lesson) continue; // only reviews were asked for and none are due
    if (!lines.length) lines.push(t('خطتك مستنياك. افتح التطبيق وكمل من مكانك.', 'Your plan is ready. Open the app and carry on.'));
    out.push({ id: 1, at: when, title: t('ميعاد المذاكرة', 'Time to study'), body: lines.join(' '), path: r.lesson ? '/plan' : '/review' });
  }
  if (r.weekly) for (let i = 0; i < 30; i++) { const d = addDays(o.plan[0].date, i), when = at(d, r.time) + 60_000; if (d.getDay() === 5 && when > o.now) out.push({ id: 2, at: when, title: t('تقرير الأسبوع', 'Your week'), body: t('شوف ذاكرت قد إيه الأسبوع ده وإيه اللي جاي.', 'See what you did this week and what comes next.'), path: '/progress' }); }
  return out;
}
