import type { PlacementArea } from '../content/types';
import { placementLevels } from './config';

export type AreaLevel = 'new' | 'partial' | 'known';
export interface AreaResult { right: number; total: number; level: AreaLevel }

/** Two misses in an area are enough to know it needs study: the rest of its questions are skipped. */
export const areaFinished = (a: PlacementArea, answers: boolean[]) =>
  answers.length >= a.questions.length || answers.filter((x) => !x).length >= 2;

export function areaResult(a: PlacementArea, answers: boolean[]): AreaResult {
  const total = a.questions.length;
  const right = answers.filter(Boolean).length;
  const share = right / total;
  return { right, total, level: share >= placementLevels.known ? 'known' : share >= placementLevels.partial ? 'partial' : 'new' };
}
