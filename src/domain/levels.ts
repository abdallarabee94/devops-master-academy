import type { Stage } from '../content/types';

export interface Level { id: string; ar: string; en: string; needs: (stages: Stage[]) => string[] }
const upTo = (tiers: string[]) => (s: Stage[]) => s.filter((x) => tiers.includes(x.tier)).map((x) => x.id);
/** A level is reached when all its stages are finished 100%. */
export const levels: Level[] = [
  { id: 'start', ar: 'بداية الطريق', en: 'Starting out', needs: () => [] },
  { id: 'it', ar: 'فاهم أساسيات الـ IT', en: 'IT Foundations', needs: () => ['it'] },
  { id: 'linux', ar: 'مستخدم Linux قوي', en: 'Linux User', needs: () => ['it', 'linux'] },
  { id: 'docker', ar: 'شغال بالـ Containers', en: 'Container Builder', needs: () => ['it', 'linux', 'docker'] },
  { id: 'junior', ar: 'Junior DevOps Engineer', en: 'Junior DevOps Engineer', needs: upTo(['junior']) },
  { id: 'mid', ar: 'Mid-Level DevOps Engineer', en: 'Mid-Level DevOps Engineer', needs: upTo(['junior', 'mid']) },
  { id: 'pro', ar: 'Professional DevOps Engineer', en: 'Professional DevOps Engineer', needs: upTo(['junior', 'mid', 'pro']) },
];
export function currentLevel(stages: Stage[], pct: (id: string) => number) {
  let i = 0;
  while (i + 1 < levels.length && levels[i + 1].needs(stages).every((id) => pct(id) >= 0.99999)) i++;
  return { level: levels[i], next: levels[i + 1] };
}
