import { DatabaseSync } from 'node:sqlite';
import { serialize } from '../src/db/serialize';
import { migrate } from '../src/db/migrations';
import { Repo } from '../src/db/repo';
import type { Lesson, Question, Stage } from '../src/content/types';

export function rawDb() {
  const d = new DatabaseSync(':memory:');
  return serialize({
    exec: async (sql) => { d.exec(sql); },
    run: async (sql, ...p) => Number(d.prepare(sql).run(...(p as any[])).changes),
    all: async (sql, ...p) => d.prepare(sql).all(...(p as any[])) as any,
  });
}
export async function newRepo(clock = { t: new Date(2026, 11, 22, 20).getTime() }) {
  const db = rawDb();
  await migrate(db);
  return { db, clock, repo: new Repo(db, () => clock.t) };
}
export const q = (id: string, extra: Partial<Question> = {}): Question =>
  ({ id, kind: 'mcq', q: id, options: ['right', 'b', 'c'], explain: 'x', level: 1, ...extra }) as Question;
export const lesson = (id: string, stage: string, topics: string[], extra: Partial<Lesson> = {}): Lesson =>
  ({ id, stage, course: 'main', topics, prereqs: [], videos: [], quiz: [{ id: `${id}-q1`, kind: 'tf', q: '?', answer: true, explain: '', level: 1 }], minutes: 30, lab: { minutes: 30, steps: [{ do: 'x' }] }, ...extra }) as unknown as Lesson;
export const stage = (id: string, topics: string[], extra: Partial<Stage> = {}): Stage =>
  ({ id, n: 1, ar: id, en: id, tier: 'junior', hours: 10, requires: [], area: id, desc: '', courses: [{ id: 'main', ar: '', en: '', topics }], ...extra });
