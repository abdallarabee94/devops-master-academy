import type { Lesson } from '../content/types';
import { dayKey, type CardState, type LessonProgress, type OwnCard, type QStat } from '../db/repo';
import { plusDays } from './dates';
import { rightAnswerText } from './quiz';

export interface CardItem { id: string; kind: 'term' | 'command' | 'question' | 'own'; lessonId: string | null; front: string; code?: string; back: string; note?: string; ownId?: number }
/** Days until the next review after each right answer: a day, 3 days, a week, two weeks, a month, then longer. */
export const steps = [1, 3, 7, 14, 30, 60, 120];
export const newPerDay = 20;
export type Grade = 'again' | 'hard' | 'good' | 'easy';

/** Forgot: start over tomorrow. Hard: same gap again. Good: the next gap. Easy: skip one. */
export function schedule(st: CardState | undefined, g: Grade, today: string) {
  const fresh = !st || st.seen === 0;
  const at = fresh ? -1 : st.step;
  const step = g === 'again' ? 0 : g === 'hard' ? Math.max(0, at) : Math.min(steps.length - 1, at + (g === 'easy' ? 2 : 1));
  return { step, due: plusDays(today, steps[step]), lapse: g === 'again' && !fresh };
}

/** Cards come from what was really studied: read lessons, wrong answers, and the learner's own cards. */
export function allCards(lessons: Lesson[], progress: Map<string, LessonProgress>, qstats: Map<string, QStat>, own: OwnCard[], state: Map<string, CardState>): CardItem[] {
  const out: CardItem[] = own.map((c) => ({ id: `u:${c.id}`, kind: 'own', lessonId: c.lesson_id, front: c.front, back: c.back, ownId: c.id }));
  for (const l of lessons) {
    // A question answered wrong gets a card, and keeps it after it is learnt.
    for (const q of l.quiz) {
      const s = qstats.get(q.id);
      if (s && (!s.last_ok || state.has(`q:${q.id}`))) out.push({ id: `q:${q.id}`, kind: 'question', lessonId: l.id, front: q.q, code: q.code, back: rightAnswerText(q), note: q.explain });
    }
    if (!progress.get(l.id)?.read_at) continue;
    for (const t of l.terms) out.push({ id: `t:${l.id}:${t.t}`, kind: 'term', lessonId: l.id, front: t.t, back: t.ar });
    for (const c of l.commands) out.push({ id: `c:${l.id}:${c.c}`, kind: 'command', lessonId: l.id, front: c.d, back: c.ex ?? c.c });
  }
  return out;
}
/** What to review on a day: cards that are due, oldest first, then a limited number of new ones. */
export function queue(cards: CardItem[], progress: Map<string, LessonProgress>, state: Map<string, CardState>, today: string) {
  const due: CardItem[] = [], fresh: CardItem[] = [];
  for (const c of cards) {
    const s = state.get(c.id);
    if (s && s.seen > 0) { if (s.due && s.due <= today) due.push(c); continue; }
    // A lesson read today is reviewed from tomorrow. Wrong answers and own cards are ready at once.
    const read = c.lessonId ? progress.get(c.lessonId)?.read_at : null;
    if (c.kind === 'own' || c.kind === 'question' || (read && dayKey(new Date(read)) < today)) fresh.push(c);
  }
  due.sort((a, b) => (state.get(a.id)!.due! < state.get(b.id)!.due! ? -1 : 1));
  const order = { question: 0, own: 1, term: 2, command: 3 };
  fresh.sort((a, b) => order[a.kind] - order[b.kind] || (progress.get(a.lessonId ?? '')?.read_at ?? 0) - (progress.get(b.lessonId ?? '')?.read_at ?? 0));
  const startedToday = [...state.values()].filter((s) => s.first_day === today).length;
  const room = Math.max(0, newPerDay - startedToday);
  return { due, fresh: fresh.slice(0, room), waiting: Math.max(0, fresh.length - room) };
}
/** How many saved cards fall due on each of the coming days (overdue ones count for today). */
export function dueByDay(state: Map<string, CardState>, today: string, days: number) {
  const n = Array<number>(days).fill(0);
  const keys = n.map((_, i) => plusDays(today, i));
  for (const s of state.values()) { if (!s.due || !s.seen) continue; const i = s.due <= today ? 0 : keys.indexOf(s.due); if (i >= 0) n[i]++; }
  return n;
}
