import type { InterviewArea, InterviewQ } from '../content/types';
import type { Attempt } from '../db/repo';
import { plusDays } from './dates';

export type Level = 1 | 2 | 3;
export const interviewLevel = { junior: 1, mid: 2, senior: 3 } as const;
/** An answer is good when it covers at least 60% of the points it must have. */
export const goodFrom = 0.6;
export const isGood = (q: InterviewQ, got: number[]) => got.length / q.p.length >= goodFrom;

export interface Answered { id: string; ok: boolean; got?: number[]; mine?: string }
export const detailOf = (a: Attempt): Answered[] => { try { return JSON.parse(a.detail) as Answered[]; } catch { return []; } };
/** The newest answer to each question, from practice and from mock interviews. Attempts come newest first. */
export function marks(attempts: Attempt[]): Map<string, { ok: boolean; at: number }> {
  const m = new Map<string, { ok: boolean; at: number }>();
  for (const a of attempts) if (a.kind === 'interview') for (const r of detailOf(a)) if (!m.has(r.id)) m.set(r.id, { ok: r.ok, at: a.created_at });
  return m;
}
export const mocks = (attempts: Attempt[]) => attempts.filter((a) => a.kind === 'interview' && a.ref_id !== 'study');

type Marks = ReturnType<typeof marks>;
export function strength(areas: InterviewArea[], level: Level, m: Marks) {
  const qs = areas.flatMap((a) => a.items.filter((q) => q.l <= level));
  return { of: qs.length, asked: qs.filter((q) => m.has(q.id)).length, ok: qs.filter((q) => m.get(q.id)?.ok).length };
}

/** Picks questions for a mock interview: spread over the areas, new and missed ones first, and about you first when that area is in. */
export function pick(areas: InterviewArea[], level: Level, n: number, m: Marks, rnd: () => number = Math.random): InterviewQ[] {
  const rank = (q: InterviewQ) => (m.has(q.id) ? (m.get(q.id)!.ok ? 2 : 0) : 1) + (q.l === level ? 0 : 0.5) + rnd() * 0.9;
  const shuffle = <T,>(xs: T[]) => xs.map((x) => [rnd(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const soft = areas.find((a) => a.id === 'soft');
  const order = [...(soft ? [soft] : []), ...shuffle(areas.filter((a) => a.id !== 'soft'))];
  const piles = order.map((a) => a.items.filter((q) => q.l <= level).map((q) => [rank(q), q] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]));
  const out: InterviewQ[] = [];
  while (out.length < n && piles.some((p) => p.length)) for (const p of piles) { const q = p.shift(); if (q && out.length < n) out.push(q); }
  return out;
}

export interface PrepDay { day: string; areas: InterviewArea[]; mock: boolean }
/** A plan until the interview: the weakest areas first, a mock interview every third day and on the last one. */
export function prepPlan(areas: InterviewArea[], level: Level, start: string, days: number, m: Marks): PrepDay[] {
  const weak = areas.map((a) => { const s = strength([a], level, m); return [s.of ? s.ok / s.of : 1, a] as const; }).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  const plan: PrepDay[] = Array.from({ length: days }, (_, i) => ({ day: plusDays(start, i), areas: [], mock: i === days - 1 || i % 3 === 2 }));
  const study = plan.slice(0, Math.max(1, days - 1));
  const slots = Math.max(weak.length, study.length);
  for (let i = 0; i < slots; i++) study[Math.floor((i * study.length) / slots)].areas.push(weak[i % weak.length]);
  return plan;
}
