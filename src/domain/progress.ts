import type { Lesson, Stage } from '../content/types';
import type { LessonProgress, Part, StudyDay } from '../db/repo';
import { dayKey } from '../db/repo';
import { partWeights, streakSeconds } from './config';

export interface Rules { videoRequired: boolean }
export type ProgressMap = Map<string, LessonProgress>;
export const PARTS: Part[] = ['read', 'video', 'lab', 'quiz'];

/** A part that the lesson doesn't have can't be a condition. */
export const requiredParts = (l: Lesson, r: Rules): Part[] =>
  PARTS.filter((p) => (p === 'video' ? r.videoRequired && l.videos.length > 0 : p === 'lab' ? l.lab.steps.length > 0 : p === 'quiz' ? l.quiz.length > 0 : true));

export const partDone = (p: LessonProgress | undefined, part: Part) => !!p?.[`${part}_at`];

export function lessonPct(l: Lesson, map: ProgressMap, r: Rules): number {
  const p = map.get(l.id);
  if (!p) return 0;
  const req = requiredParts(l, r);
  const w = req.includes('video') ? partWeights.withVideo : partWeights.normal;
  const all = req.reduce((a, x) => a + w[x], 0);
  return Math.round((100 * req.reduce((a, x) => a + (partDone(p, x) ? w[x] : 0), 0)) / all) / 100;
}
export const lessonDone = (l: Lesson, map: ProgressMap, r: Rules) => requiredParts(l, r).every((x) => partDone(map.get(l.id), x));

/** A topic is the average of its lessons; a topic with no lesson yet is 0. */
export function topicPct(lessons: Lesson[], map: ProgressMap, r: Rules) {
  return lessons.length ? lessons.reduce((a, l) => a + lessonPct(l, map, r), 0) / lessons.length : 0;
}

const topicLessons = (s: Stage, course: string, topic: string, all: Lesson[]) =>
  all.filter((l) => l.stage === s.id && l.course === course && l.topics.includes(topic));

export function coursePct(s: Stage, courseId: string, all: Lesson[], map: ProgressMap, r: Rules) {
  const c = s.courses.find((x) => x.id === courseId)!;
  return c.topics.length ? c.topics.reduce((a, t) => a + topicPct(topicLessons(s, c.id, t, all), map, r), 0) / c.topics.length : 0;
}
/** Stage progress counts every topic in the roadmap, written or not, so it can't look finished early. */
export function stagePct(s: Stage, all: Lesson[], map: ProgressMap, r: Rules) {
  const n = s.courses.reduce((a, c) => a + c.topics.length, 0);
  return n ? s.courses.reduce((a, c) => a + coursePct(s, c.id, all, map, r) * c.topics.length, 0) / n : 0;
}
export function overallPct(stages: Stage[], all: Lesson[], map: ProgressMap, r: Rules) {
  const size = (s: Stage) => s.courses.reduce((a, c) => a + c.topics.length, 0);
  const n = stages.reduce((a, s) => a + size(s), 0);
  return stages.reduce((a, s) => a + stagePct(s, all, map, r) * size(s), 0) / n;
}
export const topicsWritten = (s: Stage, all: Lesson[]) =>
  s.courses.reduce((a, c) => a + c.topics.filter((t) => topicLessons(s, c.id, t, all).length > 0).length, 0);
export const topicCount = (s: Stage) => s.courses.reduce((a, c) => a + c.topics.length, 0);

/** 23.4% -> 23, 0.3% -> 1 and 99.8% -> 99, so 0 and 100 are only shown when they are true. */
export function showPct(x: number) {
  if (x <= 0) return 0;
  if (x >= 0.99999) return 100;
  return Math.min(99, Math.max(1, Math.round(x * 100)));
}

// ---- streak and study time
const counts = (d: StudyDay | undefined) => !!d && (d.seconds >= streakSeconds || d.parts > 0);
/** A planned day off neither adds to the streak nor breaks it. */
export function streak(days: StudyDay[], today: Date, off: (d: Date, key: string) => boolean = () => false): number {
  const m = new Map(days.map((d) => [d.day, d]));
  const c = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  if (!counts(m.get(dayKey(c)))) c.setDate(c.getDate() - 1); // today is still open
  const first = days[0]?.day ?? '9999';
  let n = 0;
  for (; dayKey(c) >= first; c.setDate(c.getDate() - 1)) { const k = dayKey(c); if (counts(m.get(k))) n++; else if (!off(c, k)) break; }
  return n;
}
export function bestStreak(days: StudyDay[], off: (d: Date, key: string) => boolean = () => false): number {
  const active = days.filter(counts);
  if (!active.length) return 0;
  const on = new Set(active.map((d) => d.day)), last = active[active.length - 1].day;
  const [y, mo, d] = active[0].day.split('-').map(Number);
  let best = 0, n = 0;
  for (const c = new Date(y, mo - 1, d, 12); dayKey(c) <= last; c.setDate(c.getDate() + 1)) { const k = dayKey(c); if (on.has(k)) best = Math.max(best, ++n); else if (!off(c, k)) n = 0; }
  return best;
}
export function lastDays(days: StudyDay[], today: Date, n: number) {
  const m = new Map(days.map((d) => [d.day, d]));
  return Array.from({ length: n }, (_, i) => {
    const c = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (n - 1 - i), 12);
    return { date: c, seconds: m.get(dayKey(c))?.seconds ?? 0 };
  });
}

/** Minutes a day: the real pace of the last 14 days once there are 3 study days, else the chosen goal. */
export function pace(days: StudyDay[], today: Date, goalMinutes: number): { minutes: number; measured: boolean } {
  const recent = lastDays(days, today, 14);
  const active = recent.filter((d) => d.seconds >= 60);
  if (active.length < 3) return { minutes: goalMinutes, measured: false };
  const span = recent.length - recent.indexOf(active[0]);
  return { minutes: Math.max(1, active.reduce((a, d) => a + d.seconds, 0) / 60 / span), measured: true };
}
/** Hours left: written lessons use their own minutes, unwritten topics their share of the stage estimate. */
export function hoursLeft(list: Stage[], all: Lesson[], map: ProgressMap, r: Rules) {
  let min = 0;
  for (const s of list) {
    for (const l of all.filter((x) => x.stage === s.id)) min += (l.minutes + l.lab.minutes) * (1 - lessonPct(l, map, r));
    if (topicCount(s)) min += (s.hours * 60 * (topicCount(s) - topicsWritten(s, all))) / topicCount(s);
  }
  return min / 60;
}
