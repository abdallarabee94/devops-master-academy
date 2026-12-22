import { count as arabic } from '../ui/count';
import type { Lesson, Stage } from '../content/types';
import { dayKey, type Snapshot, type StudyDay } from '../db/repo';
import { addDays, weekStart } from './dates';
import { coursePct, lessonDone, partDone, stagePct, type Rules } from './progress';
import { streakSeconds } from './config';

export const xpFor = { read: 10, video: 5, lab: 25, quiz: 20, exam: 100, review: 1, day: 5, goal: 10, challenge: 50, project: { beginner: 150, intermediate: 250, advanced: 400 } } as const;
export interface ProjectInfo { id: string; tier: 'beginner' | 'intermediate' | 'advanced' }

/** Points come only from saved activity, so they can always be counted again from zero. */
export function xp(s: Snapshot, projects: ProjectInfo[], goalMinutes: number) {
  let n = 0;
  for (const p of s.progress.values()) for (const k of ['read', 'video', 'lab', 'quiz'] as const) if (p[`${k}_at`]) n += xpFor[k];
  n += xpFor.exam * new Set(s.attempts.filter((a) => a.kind === 'stage' && a.passed).map((a) => a.ref_id)).size;
  for (const d of s.days) {
    n += d.reviews * xpFor.review;
    if (d.seconds >= streakSeconds || d.parts > 0) n += xpFor.day;
    if (d.seconds >= goalMinutes * 60) n += xpFor.goal;
  }
  for (const p of projects) if (s.projects.get(p.id)?.done_at) n += xpFor.project[p.tier];
  for (const id of s.awards.keys()) if (id.startsWith('w:') || id.startsWith('m:')) n += xpFor.challenge;
  return n;
}
/** Level n starts at 100 × (1 + 2 + … + (n-1)): 0, 100, 300, 600, 1000 … */
export function xpLevel(points: number) {
  let level = 1, from = 0;
  while (points >= from + level * 100) { from += level * 100; level++; }
  return { level, into: points - from, need: level * 100 };
}

export interface Badge { id: string; icon: string; ar: string; en: string; how: string; howEn: string; value: number; goal: number }
export function badges(o: { s: Snapshot; lessons: Lesson[]; stages: Stage[]; rules: Rules; bestStreak: number; projects: ProjectInfo[] }): Badge[] {
  const { s, lessons, stages, rules } = o;
  const done = lessons.filter((l) => lessonDone(l, s.progress, rules)).length;
  const labs = lessons.filter((l) => partDone(s.progress.get(l.id), 'lab')).length;
  const reviews = s.days.reduce((a, d) => a + d.reviews, 0);
  const hours = s.days.reduce((a, d) => a + d.seconds, 0) / 3600;
  const perfect = s.attempts.filter((a) => a.kind === 'lesson' && a.correct === a.total).length;
  const comeback = s.attempts.some((a) => a.kind === 'lesson' && a.passed && s.attempts.some((b) => b.kind === 'lesson' && b.ref_id === a.ref_id && !b.passed && b.created_at < a.created_at)) ? 1 : 0;
  const projects = o.projects.filter((p) => s.projects.get(p.id)?.done_at).length;
  const b = (id: string, icon: string, ar: string, en: string, how: string, howEn: string, value: number, goal: number): Badge => ({ id, icon, ar, en, how, howEn, value: Math.min(value, goal), goal });
  return [
    b('first', 'footsteps', 'أول خطوة', 'First step', 'خلص أول درس', 'Finish one lesson', done, 1),
    b('l10', 'book', 'قارئ مجتهد', 'Ten lessons', 'خلص 10 دروس', 'Finish 10 lessons', done, 10),
    b('l50', 'library', 'نص مكتبة', 'Fifty lessons', 'خلص 50 درس', 'Finish 50 lessons', done, 50),
    b('l100', 'school', 'مية درس', 'Hundred lessons', 'خلص 100 درس', 'Finish 100 lessons', done, 100),
    b('lab1', 'flask', 'إيدي في الشغل', 'Hands on', 'خلص أول Lab', 'Finish one lab', labs, 1),
    b('lab25', 'construct', 'فني', 'Technician', 'خلص 25 Lab', 'Finish 25 labs', labs, 25),
    b('lab75', 'hammer', 'أسطى', 'Craftsman', 'خلص 75 Lab', 'Finish 75 labs', labs, 75),
    b('full1', 'checkmark-done', 'من غير ولا غلطة', 'Perfect score', 'هات 100% في اختبار درس', 'Score 100% in a quiz', perfect, 1),
    b('full20', 'trophy', 'دقيق', 'Sharp', 'هات 100% في 20 اختبار', 'Score 100% in 20 quizzes', perfect, 20),
    b('back', 'refresh-circle', 'ما استسلمتش', 'Never gave up', 'انجح في اختبار سقطت فيه قبل كده', 'Pass a quiz you once failed', comeback, 1),
    b('s3', 'flame', '3 أيام ورا بعض', '3 days in a row', 'ذاكر 3 أيام متتالية', 'Study 3 days in a row', o.bestStreak, 3),
    b('s7', 'flame', 'أسبوع كامل', 'A full week', 'ذاكر 7 أيام متتالية', 'Study 7 days in a row', o.bestStreak, 7),
    b('s30', 'bonfire', 'شهر من غير انقطاع', 'A full month', 'ذاكر 30 يوم متتالي', 'Study 30 days in a row', o.bestStreak, 30),
    b('h10', 'time', '10 ساعات', '10 hours', 'ذاكر 10 ساعات', 'Study 10 hours', Math.floor(hours), 10),
    b('h100', 'hourglass', '100 ساعة', '100 hours', 'ذاكر 100 ساعة', 'Study 100 hours', Math.floor(hours), 100),
    b('r50', 'albums', 'ذاكرة شغالة', 'Memory at work', 'راجع 50 بطاقة', 'Review 50 cards', reviews, 50),
    b('r500', 'infinite', 'ما بتنساش', 'Never forgets', 'راجع 500 بطاقة', 'Review 500 cards', reviews, 500),
    b('p1', 'rocket', 'أول مشروع', 'First project', 'خلص مشروع كامل', 'Finish a project', projects, 1),
    b('p5', 'briefcase', 'Portfolio حقيقي', 'A real portfolio', 'خلص 5 مشاريع', 'Finish 5 projects', projects, 5),
    ...stages.map((st) => b(`st-${st.id}`, 'ribbon', `ختمت ${st.ar}`, `Finished ${st.en}`, 'خلص كل مواضيع المرحلة', 'Finish every topic of the stage', Math.floor(stagePct(st, lessons, s.progress, rules) * 100 + 1e-6), 100)),
  ];
}

export interface Challenge { id: string; ar: string; en: string; value: number; goal: number }
/** Three goals each week and two each month. They reset with the calendar; a finished one is saved as an award. */
export function challenges(o: { s: Snapshot; today: Date; goalMinutes: number }): { week: Challenge[]; month: Challenge[] } {
  const w = weekStart(o.today), wk = dayKey(w), end = dayKey(addDays(w, 6));
  const mk = dayKey(o.today).slice(0, 7);
  const inWeek = (d: StudyDay) => d.day >= wk && d.day <= end, inMonth = (d: StudyDay) => d.day.startsWith(mk);
  const active = (d: StudyDay) => d.seconds >= streakSeconds || d.parts > 0;
  const at = (n: number | null, test: (k: string) => boolean) => !!n && test(dayKey(new Date(n)));
  const count = (part: 'lab_at' | 'quiz_at', test: (k: string) => boolean) => [...o.s.progress.values()].filter((p) => at(p[part], test)).length;
  const week = (k: string) => k >= wk && k <= end, month = (k: string) => k.startsWith(mk);
  const monthHours = Math.max(5, Math.round((o.goalMinutes * 20) / 60));
  const c = (id: string, ar: string, en: string, value: number, goal: number): Challenge => ({ id, ar, en, value: Math.min(value, goal), goal });
  return {
    week: [
      c(`w:${wk}:days`, 'ذاكر 5 أيام الأسبوع ده', 'Study 5 days this week', o.s.days.filter((d) => inWeek(d) && active(d)).length, 5),
      c(`w:${wk}:labs`, 'خلص 3 Labs الأسبوع ده', 'Finish 3 labs this week', count('lab_at', week), 3),
      c(`w:${wk}:cards`, 'راجع 60 بطاقة الأسبوع ده', 'Review 60 cards this week', o.s.days.filter(inWeek).reduce((a, d) => a + d.reviews, 0), 60),
    ],
    month: [
      c(`m:${mk}:quiz`, 'انجح في 12 اختبار درس الشهر ده', 'Pass 12 lesson quizzes this month', count('quiz_at', month), 12),
      c(`m:${mk}:hours`, `ذاكر ${arabic(monthHours, 'hour')} الشهر ده`, `Study ${monthHours} hours this month`, Math.floor(o.s.days.filter(inMonth).reduce((a, d) => a + d.seconds, 0) / 3600), monthHours),
    ],
  };
}

export interface Certificate { id: string; ar: string; en: string; ready: boolean; pct: number; examNeeded: boolean; score: number | null; date: number | null }
/** A stage certificate needs every topic of the stage and a passed stage exam; a course needs its topics. */
export function certificates(s: Snapshot, stages: Stage[], lessons: Lesson[], rules: Rules): Certificate[] {
  const last = (ls: Lesson[]) => Math.max(0, ...ls.map((l) => Math.max(...(['read_at', 'lab_at', 'quiz_at'] as const).map((k) => s.progress.get(l.id)?.[k] ?? 0))));
  const out: Certificate[] = [];
  for (const st of stages) {
    const mine = lessons.filter((l) => l.stage === st.id), pct = stagePct(st, lessons, s.progress, rules);
    const pass = s.attempts.filter((a) => a.kind === 'stage' && a.ref_id === st.id && a.passed);
    const best = pass.length ? Math.max(...pass.map((a) => a.correct / a.total)) : null;
    const full = pct >= 0.99999;
    out.push({ id: st.id, ar: st.ar, en: st.en, pct, ready: full && best !== null, examNeeded: full && best === null, score: best, date: full && pass.length ? Math.max(last(mine), Math.min(...pass.map((a) => a.created_at))) : null });
    if (st.courses.length > 1) for (const c of st.courses) {
      const p = coursePct(st, c.id, lessons, s.progress, rules);
      out.push({ id: `${st.id}.${c.id}`, ar: `كورس ${c.ar}`, en: `${c.en} course`, pct: p, ready: p >= 0.99999, examNeeded: false, score: null, date: p >= 0.99999 ? last(mine.filter((l) => l.course === c.id)) : null });
    }
  }
  const main = out.filter((c) => !c.id.includes('.')), all = main.every((c) => c.ready);
  out.push({ id: 'path', ar: 'المسار الكامل: من IT لحد DevOps', en: 'The full DevOps path', pct: main.filter((c) => c.ready).length / main.length, ready: all, examNeeded: false, score: all ? main.reduce((a, c) => a + c.score!, 0) / main.length : null, date: all ? Math.max(...main.map((c) => c.date!)) : null });
  return out;
}
