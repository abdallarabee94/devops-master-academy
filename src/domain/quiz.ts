import type { Question } from '../content/types';
import type { QStat } from '../db/repo';

export type Answer = string | boolean | string[] | undefined;
export type Rng = () => number;
export function shuffle<T>(a: T[], rng: Rng = Math.random): T[] {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}

/** Phone keyboards change quotes and dashes and add spaces: undo that, keep everything that matters. */
export function normalize(s: string, isCommand: boolean) {
  let x = s.replace(/[\u200e\u200f\u2066-\u2069\u00a0]/g, ' ').replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '--').replace(/–/g, '-');
  x = x.trim().replace(/\s+/g, ' ');
  if (isCommand) return x.replace(/^[$#] /, '');
  return x.toLowerCase().replace(/[.!؟?،]+$/, '').replace(/[أإآ]/g, 'ا').replace(/ة$/, 'ه').replace(/^ال/, '');
}

export function isRight(q: Question, a: Answer): boolean {
  if (a === undefined) return false;
  switch (q.kind) {
    case 'tf': return a === q.answer;
    case 'fill': case 'command': return typeof a === 'string' && q.accept.some((x) => normalize(x, q.kind === 'command') === normalize(a, q.kind === 'command'));
    case 'order': return Array.isArray(a) && a.length === q.items.length && a.every((x, i) => x === q.items[i]);
    default: return a === q.options[0];
  }
}
export const answered = (q: Question, a: Answer) =>
  q.kind === 'order' ? Array.isArray(a) && a.length === q.items.length : typeof a === 'string' ? a.trim() !== '' : a !== undefined;

/** New questions first, then the ones answered wrong last time, then the least seen; easy to hard. */
export function buildQuiz(bank: Question[], size: number, stats: Map<string, QStat>, rng: Rng = Math.random): Question[] {
  const rank = (q: Question) => { const s = stats.get(q.id); return !s ? 0 : !s.last_ok ? 1 : 1 + s.seen; };
  return shuffle(bank, rng).sort((a, b) => rank(a) - rank(b)).slice(0, size).sort((a, b) => a.level - b.level);
}
export function rightAnswerText(q: Question): string {
  switch (q.kind) {
    case 'tf': return q.answer ? 'صح' : 'غلط';
    case 'fill': case 'command': return q.accept[0];
    case 'order': return q.items.map((x, i) => `${i + 1}. ${x}`).join('\n');
    default: return q.options[0];
  }
}
