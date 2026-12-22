import { describe, expect, it } from 'vitest';
import type { CareerLevel } from '../src/content/types';
import { dayKey } from '../src/db/repo';
import { badges, certificates, challenges, xp, xpFor, xpLevel } from '../src/domain/awards';
import { allCards, dueByDay, newPerDay, queue, schedule, steps } from '../src/domain/cards';
import { daysBetween, plusDays, weekStart } from '../src/domain/dates';
import { buildPlan, lessonsAhead } from '../src/domain/plan';
import { bestStreak, streak } from '../src/domain/progress';
import { readiness } from '../src/domain/readiness';
import { lesson, newRepo, q, stage } from './helpers';

const rules = { videoRequired: false };
const L = (id: string, st: string, topics: string[], x = {}) => lesson(id, st, topics, { terms: [{ t: 'A' + id, ar: 'a' }], commands: [{ c: 'ls', d: 'list' }], quiz: [q(`${id}-q1`), q(`${id}-q2`)], ...x });

describe('dates', () => {
  it('crosses months and the summer time change', () => {
    expect(plusDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(plusDays('2027-04-29', 3)).toBe('2027-05-02');
    expect(daysBetween('2027-04-20', '2027-05-04')).toBe(14);
    expect(dayKey(weekStart(new Date(2026, 11, 22)))).toBe('2026-12-19'); // Tuesday -> Saturday
    expect(dayKey(weekStart(new Date(2026, 11, 19)))).toBe('2026-12-19');
  });
});

describe('review cards', () => {
  it('goes 1, 3, 7, 14, 30 days with right answers and starts over after a lapse', async () => {
    const { repo, clock } = await newRepo();
    let day = '2026-12-22'; const gaps: number[] = [];
    for (let i = 0; i < 5; i++) {
      clock.t = new Date(day + 'T18:00').getTime();
      const n = schedule((await repo.load()).cardState.get('t:a'), 'good', day);
      gaps.push(daysBetween(day, n.due)); await repo.reviewCard('t:a', n); day = n.due;
    }
    expect(gaps).toEqual([1, 3, 7, 14, 30]);
    const st = (await repo.load()).cardState.get('t:a')!;
    expect(schedule(st, 'again', day)).toEqual({ step: 0, due: plusDays(day, 1), lapse: true });
    expect(schedule(st, 'hard', day).step).toBe(4);
    expect(schedule({ ...st, step: steps.length - 1 }, 'easy', day).step).toBe(steps.length - 1);
    expect(schedule(undefined, 'again', day).lapse).toBe(false);
  });
  it('makes cards only from read lessons, wrong answers and own cards', async () => {
    const { repo, clock } = await newRepo();
    const ls = [L('a', 's', ['x']), L('b', 's', ['y'])];
    await repo.completePart('a', 'read');
    await repo.saveAttempt({ kind: 'lesson', ref: 'b', passMark: 80, results: [{ id: 'b-q1', ok: false }, { id: 'b-q2', ok: true }] });
    await repo.addCard(null, 'mine', 'back');
    let s = await repo.load();
    const cards = allCards(ls, s.progress, s.qstats, s.cards, s.cardState);
    expect(cards.map((c) => c.id).sort()).toEqual(['c:a:ls', 'q:b-q1', 't:a:Aa', 'u:1']);
    // Same day: only the wrong answer and the own card. The lesson waits for tomorrow.
    expect(queue(cards, s.progress, s.cardState, '2026-12-22').fresh.map((c) => c.id)).toEqual(['q:b-q1', 'u:1']);
    expect(queue(cards, s.progress, s.cardState, '2026-12-23').fresh.length).toBe(4);
    await repo.setCardHard('t:a:Aa', true);
    s = await repo.load();
    expect(queue(cards, s.progress, s.cardState, '2026-12-23').fresh.length).toBe(4); // a star is not a review
    await repo.reviewCard('u:1', schedule(undefined, 'good', '2026-12-22'));
    s = await repo.load();
    expect(s.days[0].reviews).toBe(1);
    expect(queue(cards, s.progress, s.cardState, '2026-12-22').due).toEqual([]);
    expect(queue(cards, s.progress, s.cardState, '2026-12-25').due.map((c) => c.id)).toEqual(['u:1']); // two days late, still there
    expect(dueByDay(s.cardState, '2026-12-22', 3)).toEqual([0, 1, 0]);
    expect(dueByDay(s.cardState, '2026-12-30', 3)).toEqual([1, 0, 0]);
    await repo.deleteCard(1); s = await repo.load();
    expect(s.cards).toEqual([]); expect(s.cardState.has('u:1')).toBe(false);
    void clock;
  });
  it('limits new cards per day', async () => {
    const { repo } = await newRepo();
    for (let i = 0; i < 30; i++) await repo.addCard(null, 'f' + i, 'b');
    let s = await repo.load(); const get = () => queue(allCards([], s.progress, s.qstats, s.cards, s.cardState), s.progress, s.cardState, '2026-12-22');
    expect([get().fresh.length, get().waiting]).toEqual([newPerDay, 30 - newPerDay]);
    for (let i = 1; i <= 5; i++) await repo.reviewCard(`u:${i}`, schedule(undefined, 'good', '2026-12-22'));
    s = await repo.load();
    expect(get().fresh.length).toBe(newPerDay - 5);
  });
});

describe('daily plan', () => {
  const st = [stage('s', ['x', 'y', 'z'])], ls = [L('a', 's', ['x']), L('b', 's', ['y']), L('c', 's', ['z'])]; // read 30, lab 30, quiz 8
  const today = new Date(2026, 11, 22, 20);
  const make = async (repo: any, minutes = 60, off = (_: Date, __: string) => false, day = today) => { const s = await repo.load(); return buildPlan({ today: day, days: 7, minutes, lessons: ls, map: s.progress, rules, isOff: off, reviewMinutes: () => 0, ahead: lessonsAhead(ls, st, s.progress, rules, () => false) }); };
  const show = (d: any) => d.tasks.map((t: any) => `${t.lesson.id}.${t.part}:${t.minutes}${t.done ? '*' : ''}`).join(' ');
  it('fills each day with what is left, in order', async () => {
    const { repo } = await newRepo();
    const p = await make(repo);
    expect(show(p[0])).toBe('a.read:30 a.lab:30');
    expect(show(p[1])).toBe('a.quiz:8 b.read:30 b.lab:22');
    expect(show(p[2])).toBe('b.lab:8 b.quiz:8 c.read:30 c.lab:14');
    expect(p[2].tasks[0].carried).toBe(true);
  });
  it('loses nothing on a missed day or a day off, and shows what was done today', async () => {
    const { repo } = await newRepo();
    await repo.completePart('a', 'read');
    let p = await make(repo);
    expect(show(p[0])).toBe('a.read:30* a.lab:30');
    const total = (x: any[]) => x.flatMap((d) => d.tasks).filter((t) => !t.done).reduce((a, t) => a + t.minutes, 0);
    const all = total(p);
    p = await make(repo, 60, (_, k) => k === '2026-12-22' || k === '2026-12-23');
    expect(show(p[0])).toBe('a.read:30*'); expect(p[1].tasks).toEqual([]); expect(total(p)).toBe(all);
    p = await make(repo, 60, () => false, new Date(2026, 11, 26, 9));
    expect(show(p[0])).toBe('a.lab:30 a.quiz:8 b.read:22');
  });
  it('gives something to do even on a short day', async () => {
    const { repo } = await newRepo();
    expect(show((await make(repo, 5))[0])).toBe('a.read:5');
  });
});

describe('streak with days off', () => {
  const d = (day: string, seconds = 600) => ({ day, seconds, parts: 0, reviews: 0 });
  const off = (x: Date) => x.getDay() === 5;
  it('a planned day off does not break it', () => {
    const days = [d('2026-12-16'), d('2026-12-17'), d('2026-12-19'), d('2026-12-20')]; // the 18th is a Friday
    expect(streak(days, new Date(2026, 11, 20))).toBe(2);
    expect(streak(days, new Date(2026, 11, 20), off)).toBe(4);
    expect(bestStreak(days)).toBe(2); expect(bestStreak(days, off)).toBe(4);
    expect(streak([], new Date(), () => true)).toBe(0);
  });
});

describe('points, badges, certificates, readiness', () => {
  const st = [stage('s', ['x'])], ls = [L('a', 's', ['x'])], pr = [{ id: 'p', tier: 'beginner' as const }];
  it('counts from saved activity only', async () => {
    const { repo } = await newRepo();
    expect(xp(await repo.load(), pr, 60)).toBe(0);
    await repo.openLesson('a', 'read');
    expect(xp(await repo.load(), pr, 60)).toBe(0);
    for (const p of ['read', 'lab'] as const) await repo.completePart('a', p);
    expect(xp(await repo.load(), pr, 60)).toBe(xpFor.read + xpFor.lab + xpFor.day);
    await repo.saveAttempt({ kind: 'lesson', ref: 'a', passMark: 80, results: [{ id: 'a-q1', ok: true }] });
    await repo.finishProject('p', 100);
    let s = await repo.load();
    expect(xp(s, pr, 60)).toBe(10 + 25 + 20 + 5 + 150);
    const b = Object.fromEntries(badges({ s, lessons: ls, stages: st, rules, bestStreak: 1, projects: pr }).map((x) => [x.id, x]));
    expect([b.first.value, b.lab1.value, b.p1.value, b.full1.value, b.back.value, b['st-s'].value]).toEqual([1, 1, 1, 1, 0, 100]);
    let c = certificates(s, st, ls, rules);
    expect(c.map((x) => [x.id, x.ready, x.examNeeded])).toEqual([['s', false, true], ['path', false, false]]);
    await repo.saveAttempt({ kind: 'stage', ref: 's', passMark: 80, results: [{ id: 'a-q1', ok: true }, { id: 'a-q2', ok: true }] });
    s = await repo.load(); c = certificates(s, st, ls, rules);
    expect(c.map((x) => [x.ready, x.score])).toEqual([[true, 1], [true, 1]]);
    expect(dayKey(new Date(c[0].date!))).toBe('2026-12-22');
    expect(challenges({ s, today: new Date(2026, 11, 22), goalMinutes: 60 }).week.map((x) => x.value)).toEqual([1, 1, 0]);
  });
  it('has level steps of 100, 200, 300', () => {
    expect([0, 99, 100, 299, 300].map((n) => xpLevel(n).level)).toEqual([1, 1, 2, 2, 3]);
    expect(xpLevel(150)).toEqual({ level: 2, into: 50, need: 200 });
  });
  it('readiness needs skills, projects and exams, not opened lessons', async () => {
    const { repo } = await newRepo();
    const lv = { id: 'junior', ar: '', en: '', about: '', skills: [{ ar: '', en: '', stages: ['s'], w: 1 }], projects: ['p', 'p2'] } as CareerLevel;
    const at = async () => readiness(lv, st, ls, await repo.load()).total;
    await repo.completePart('a', 'read');
    expect(await at()).toBe(0);
    await repo.completePart('a', 'lab');
    await repo.saveAttempt({ kind: 'lesson', ref: 'a', passMark: 80, results: [{ id: 'a-q1', ok: true }] });
    expect(await at()).toBeCloseTo(0.5);
    await repo.finishProject('p', 80);
    expect(await at()).toBeCloseTo(0.5 + 0.3 * 0.4);
    await repo.reopenProject('p');
    expect(await at()).toBeCloseTo(0.5);
    await repo.saveAttempt({ kind: 'stage', ref: 's', passMark: 80, results: [{ id: 'a-q1', ok: true }] });
    expect(await at()).toBeCloseTo(0.7);
  });
});

describe('photos and backups of the new tables', () => {
  it('comes back on a new phone, and goes with its note', async () => {
    const a = await newRepo();
    await a.repo.addNote('a', 'n'); await a.repo.addPhoto('note', '1', 'data:image/jpeg;base64,AAAA'); await a.repo.addPhoto('lab', 'a', 'data:image/jpeg;base64,BBBB');
    await a.repo.setDayOff('2026-12-25', true); await a.repo.addAwards(['first']); await a.repo.setProjectStep('p', 0, true); await a.repo.saveProject('p', 'https://github.com/x/y', 'z');
    await a.repo.addCard('a', 'f', 'b'); await a.repo.saveContent('u-1', 'lesson', '{}');
    const b = await newRepo();
    await b.repo.importAll(JSON.parse(JSON.stringify(await a.repo.exportAll())));
    expect(await b.repo.load()).toEqual(await a.repo.load());
    expect(await b.repo.photo(1)).toBe('data:image/jpeg;base64,AAAA');
    await b.repo.deleteNote(1);
    expect((await b.repo.load()).photos.map((p) => p.kind)).toEqual(['lab']);
  });
  it('takes a backup made by version 1.1', async () => {
    const { repo } = await newRepo();
    await repo.importAll({ app: 'devops-master-academy', schema: 1, exported_at: 1, tables: { study_days: [{ day: '2026-12-20', seconds: 900, parts: 1 }], notes: [] } });
    expect((await repo.load()).days).toEqual([{ day: '2026-12-20', seconds: 900, parts: 1, reviews: 0 }]);
  });
});
