import type { Lesson, Stage } from '../content/types';
import type { AreaResult } from './placement';
import { lessonDone, type ProgressMap, type Rules } from './progress';

export interface Ctx { stages: Stage[]; lessons: Lesson[]; map: ProgressMap; rules: Rules; placement: Record<string, AreaResult> }
export type Lock = { open: true } | { open: false; need: { stage?: Stage; lesson?: Lesson } };

const placedOut = (s: Stage, c: Ctx) => !!s.area && c.placement[s.area]?.level === 'known';
/** Finished here, or already known from the placement test. */
export function stageSatisfied(s: Stage, c: Ctx) {
  if (placedOut(s, c)) return true;
  const own = c.lessons.filter((l) => l.stage === s.id);
  return own.length > 0 && own.every((l) => lessonDone(l, c.map, c.rules));
}
export function stageLock(s: Stage, c: Ctx): Lock {
  if (placedOut(s, c)) return { open: true };
  for (const id of s.requires) {
    const req = c.stages.find((x) => x.id === id)!;
    if (!stageSatisfied(req, c)) return { open: false, need: { stage: req } };
  }
  return { open: true };
}
export function lessonLock(l: Lesson, c: Ctx): Lock {
  // Once a lesson was finished it stays open for review, whatever changes later.
  if (lessonDone(l, c.map, c.rules)) return { open: true };
  const s = c.stages.find((x) => x.id === l.stage)!;
  const sl = stageLock(s, c);
  if (!sl.open) return sl;
  if (placedOut(s, c)) return { open: true };
  const own = c.lessons.filter((x) => x.stage === l.stage);
  const prev = own[own.findIndex((x) => x.id === l.id) - 1];
  for (const need of [prev, ...l.prereqs.map((id) => c.lessons.find((x) => x.id === id))]) {
    if (!need || lessonDone(need, c.map, c.rules)) continue;
    const ns = c.stages.find((x) => x.id === need.stage)!;
    if (need.stage !== l.stage && placedOut(ns, c)) continue;
    return { open: false, need: { lesson: need } };
  }
  return { open: true };
}

/** Where "Continue Learning" goes: the last open unfinished lesson, else the next one in the path. */
export function nextLesson(c: Ctx, resume = true): Lesson | undefined {
  const open = c.lessons.filter((l) => !lessonDone(l, c.map, c.rules) && lessonLock(l, c).open);
  const at = (l: Lesson) => c.map.get(l.id)?.last_opened_at ?? 0;
  const started = open.filter((l) => resume && at(l) > 0).sort((a, b) => at(b) - at(a))[0];
  // Stages known from the placement test are there for review, so they come last.
  return started ?? open.find((l) => !placedOut(c.stages.find((s) => s.id === l.stage)!, c)) ?? open[0];
}
