import type { Lesson, Stage } from '../content/types';
import { dayKey, type LessonProgress, type Part } from '../db/repo';
import { addDays } from './dates';
import { lessonDone, partDone, requiredParts, type ProgressMap, type Rules } from './progress';

export interface PlanTask { kind: 'part'; lesson: Lesson; part: Part; minutes: number; total: number; done: boolean; carried?: boolean }
export interface PlanDay { date: Date; key: string; off: boolean; tasks: PlanTask[] }
export const secondsPerCard = 15;
export const quizMinutes = 8;

/** "12:30" or "1:02:03" to minutes; 12 when the length is not known. */
export function videoMinutes(l: Lesson) {
  const d = l.videos[0]?.duration?.split(':').map(Number);
  if (!d || d.some((x) => !Number.isFinite(x))) return 12;
  return Math.max(1, Math.round(d.reduce((a, x) => a * 60 + x, 0) / 60));
}
export const partMinutes = (l: Lesson, p: Part) => (p === 'read' ? l.minutes : p === 'lab' ? l.lab.minutes : p === 'quiz' ? quizMinutes : videoMinutes(l));

/** The parts of a lesson in the order a learner should do them. The video is planned even when it is optional. */
export function planParts(l: Lesson, r: Rules): Part[] {
  const req = requiredParts(l, r);
  return (['read', 'video', 'lab', 'quiz'] as Part[]).filter((p) => req.includes(p) || (p === 'video' && l.videos.length > 0));
}
/** Lessons still to finish, in path order, starting with the one the learner is on. Stages known from placement come last. */
export function lessonsAhead(lessons: Lesson[], stages: Stage[], map: ProgressMap, r: Rules, known: (s: Stage) => boolean, current?: Lesson) {
  const skip = new Set(stages.filter(known).map((s) => s.id));
  const left = lessons.filter((l) => !lessonDone(l, map, r) && l.id !== current?.id);
  const main = left.filter((l) => !skip.has(l.stage));
  return [...(current ? [current] : []), ...main, ...left.filter((l) => skip.has(l.stage))];
}
const doneOn = (p: LessonProgress | undefined, part: Part, day: string) => { const at = p?.[`${part}_at`]; return !!at && dayKey(new Date(at)) === day; };

/**
 * Builds the coming days from what is really left, so a missed day never loses anything:
 * the next time the plan is built, the same work simply starts from today.
 */
export function buildPlan(o: {
  today: Date; days: number; minutes: number; ahead: Lesson[]; lessons: Lesson[]; map: ProgressMap; rules: Rules;
  isOff: (d: Date, key: string) => boolean; reviewMinutes: (i: number) => number;
}): PlanDay[] {
  const todayKey = dayKey(o.today);
  const finished: PlanTask[] = o.lessons.flatMap((l) => planParts(l, o.rules).filter((p) => doneOn(o.map.get(l.id), p, todayKey)).map((p) => ({ kind: 'part' as const, lesson: l, part: p, minutes: partMinutes(l, p), total: partMinutes(l, p), done: true })));
  const queue = o.ahead.flatMap((l) => planParts(l, o.rules).filter((p) => !partDone(o.map.get(l.id), p)).map((p) => ({ l, p, left: partMinutes(l, p) })));
  let k = 0;
  return Array.from({ length: o.days }, (_, i) => {
    const date = addDays(o.today, i), key = dayKey(date), off = o.isOff(date, key);
    const tasks: PlanTask[] = i === 0 ? [...finished] : [];
    let room = off ? 0 : o.minutes - o.reviewMinutes(i) - tasks.reduce((a, t) => a + t.minutes, 0);
    // A short leftover isn't worth starting something new, unless the day is still empty.
    while (k < queue.length && (room >= 8 || (!off && !tasks.length && room > 0))) {
      const q = queue[k], total = partMinutes(q.l, q.p);
      // Quizzes and videos stay whole; long reading and labs may continue the next day.
      const whole = q.p === 'quiz' || q.p === 'video' || q.left <= room + 5;
      const use = whole ? q.left : room;
      tasks.push({ kind: 'part', lesson: q.l, part: q.p, minutes: use, total, done: false, carried: q.left < total });
      room -= use; q.left -= use;
      if (q.left <= 0) k++; else break;
    }
    return { date, key, off, tasks };
  });
}
