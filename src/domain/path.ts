import type { Lesson, Stage } from '../content/types';
import type { AreaResult } from './placement';
import { lessonDone, type ProgressMap, type Rules } from './progress';

// Nothing is locked: every stage, lesson, lab and lesson quiz opens at any time.
// This file only knows the recommended order, to say where to go next.
export interface Ctx { stages: Stage[]; lessons: Lesson[]; map: ProgressMap; rules: Rules; placement: Record<string, AreaResult> }

const placedOut = (s: Stage, c: Ctx) => !!s.area && c.placement[s.area]?.level === 'known';

/**
 * Where "Continue Learning" goes. The lesson opened last, if it is not finished; if it is, the next one of its stage.
 * Otherwise the first unfinished lesson of the path. Stages known from the placement test come last.
 */
export function nextLesson(c: Ctx, resume = true): Lesson | undefined {
  const left = c.lessons.filter((l) => !lessonDone(l, c.map, c.rules));
  if (resume) {
    const at = (l: Lesson) => c.map.get(l.id)?.last_opened_at ?? 0;
    const last = c.lessons.reduce<Lesson | undefined>((a, l) => (at(l) > (a ? at(a) : 0) ? l : a), undefined);
    if (last) {
      if (left.includes(last)) return last;
      const own = c.lessons.filter((l) => l.stage === last.stage), from = own.indexOf(last);
      const after = own.slice(from + 1).find((l) => left.includes(l));
      if (after) return after;
    }
  }
  return left.find((l) => !placedOut(c.stages.find((s) => s.id === l.stage)!, c)) ?? left[0];
}
