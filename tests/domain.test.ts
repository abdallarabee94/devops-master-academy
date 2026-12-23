import { describe, expect, it } from 'vitest';
import type { LessonProgress } from '../src/db/repo';
import { hoursLeft, lastDays, lessonDone, lessonPct, overallPct, pace, showPct, stagePct, streak } from '../src/domain/progress';
import { nextLesson, type Ctx } from '../src/domain/path';
import { buildQuiz, isRight, normalize } from '../src/domain/quiz';
import { areaFinished, areaResult } from '../src/domain/placement';
import { currentLevel } from '../src/domain/levels';
import { lesson, q, stage } from './helpers';

const p = (id: string, parts: string, last = 0): [string, LessonProgress] => [id, {
  lesson_id: id, opened_at: 1, last_opened_at: last, last_part: 'read', best_score: null, confidence: null,
  read_at: parts.includes('r') ? 1 : null, video_at: parts.includes('v') ? 1 : null, lab_at: parts.includes('l') ? 1 : null, quiz_at: parts.includes('q') ? 1 : null,
}];
const vid = [{ id: 'x' }] as any;
const off = { videoRequired: false }, on = { videoRequired: true };

describe('lesson progress', () => {
  const l = lesson('a', 's', ['T1'], { videos: vid });
  it('opening a lesson gives nothing', () => expect(lessonPct(l, new Map([p('a', '')]), off)).toBe(0));
  it('needs reading, lab and quiz', () => {
    expect(lessonPct(l, new Map([p('a', 'r')]), off)).toBe(0.3);
    expect(lessonDone(l, new Map([p('a', 'rq')]), off)).toBe(false);
    expect(lessonPct(l, new Map([p('a', 'rlq')]), off)).toBe(1);
    expect(lessonDone(l, new Map([p('a', 'rlq')]), off)).toBe(true);
  });
  it('needs the video only when it is required and exists', () => {
    expect(lessonDone(l, new Map([p('a', 'rlq')]), on)).toBe(false);
    expect(lessonPct(l, new Map([p('a', 'rvlq')]), on)).toBe(1);
    expect(lessonDone(lesson('a', 's', ['T1']), new Map([p('a', 'rlq')]), on)).toBe(true);
  });
});

describe('stage and overall progress', () => {
  const s1 = stage('s1', ['A', 'B', 'C', 'D']), s2 = stage('s2', ['X', 'Y', 'Z', 'W'], { requires: ['s1'] });
  const all = [lesson('a', 's1', ['A', 'B']), lesson('b', 's1', ['C'])]; // D and all of s2 have no lesson
  it('is 0 with no activity', () => expect(overallPct([s1, s2], all, new Map(), off)).toBe(0));
  it('unwritten topics count as not done', () => {
    const m = new Map([p('a', 'rlq'), p('b', 'rlq')]);
    expect(stagePct(s1, all, m, off)).toBeCloseTo(0.75);
    expect(overallPct([s1, s2], all, m, off)).toBeCloseTo(0.375);
  });
  it('hours left falls only with real progress', () => {
    const start = hoursLeft([s1], all, new Map(), off);
    expect(start).toBeCloseTo(2 + 2.5);
    expect(hoursLeft([s1], all, new Map([p('a', 'rlq')]), off)).toBeCloseTo(start - 1);
  });
  it('shows 0 and 100 only when true', () => {
    expect([0, 0.001, 0.234, 0.998, 1].map(showPct)).toEqual([0, 1, 23, 99, 100]);
  });
});

describe('where to go next', () => {
  const s1 = stage('s1', ['A', 'B']), s2 = stage('s2', ['X', 'Y'], { requires: ['s1'] });
  const L = [lesson('a', 's1', ['A']), lesson('b', 's1', ['B']), lesson('x', 's2', ['X']), lesson('y', 's2', ['Y'])];
  const ctx = (m: Ctx['map'], pl: Ctx['placement'] = {}): Ctx => ({ stages: [s1, s2], lessons: L, map: m, rules: off, placement: pl });
  const known = { s1: { right: 3, total: 3, level: 'known' as const } };
  it('starts at the first lesson', () => expect(nextLesson(ctx(new Map()))?.id).toBe('a'));
  it('goes on to the lesson opened last, wherever it is', () => {
    expect(nextLesson(ctx(new Map([p('a', 'rl', 5), p('y', '', 9)])))?.id).toBe('y');
  });
  it('after a finished lesson, offers the next one of the same stage, not the start of the path', () => {
    expect(nextLesson(ctx(new Map([p('x', 'rlq', 9)])))?.id).toBe('y');
  });
  it('after the last lesson of a stage, goes back to the first unfinished one', () => {
    expect(nextLesson(ctx(new Map([p('a', 'rlq', 1), p('y', 'rlq', 9)])))?.id).toBe('b');
  });
  it('offers a stage known from placement last, and knowing is not finishing', () => {
    const c = ctx(new Map(), known);
    expect(nextLesson(c)?.id).toBe('x');
    expect(overallPct(c.stages, L, c.map, off)).toBe(0);
    expect(nextLesson(ctx(new Map([p('x', 'rlq'), p('y', 'rlq')]), known))?.id).toBe('a');
  });
  it('the start after placement ignores what was opened before', () => expect(nextLesson(ctx(new Map([p('y', '', 9)])), false)?.id).toBe('a'));
  it('is empty when all is finished', () => expect(nextLesson(ctx(new Map(L.map((l) => p(l.id, 'rlq')))))).toBeUndefined());
});

describe('grading', () => {
  it('choice, true/false and order', () => {
    expect(isRight(q('a'), 'right')).toBe(true);
    expect(isRight(q('a'), 'b')).toBe(false);
    expect(isRight(q('a'), undefined)).toBe(false);
    const tf = q('t', { kind: 'tf', answer: false } as any);
    expect([isRight(tf, false), isRight(tf, true), isRight(tf, undefined)]).toEqual([true, false, false]);
    const o = q('o', { kind: 'order', items: ['1', '2', '3'] } as any);
    expect([isRight(o, ['1', '2', '3']), isRight(o, ['2', '1', '3']), isRight(o, ['1', '2'])]).toEqual([true, false, false]);
  });
  it('commands: forgives the phone keyboard, not the command', () => {
    const c = q('c', { kind: 'command', accept: ['docker run -d --name web "nginx"'] } as any);
    expect(isRight(c, '  $ docker run  -d —name web “nginx” ')).toBe(true);
    expect(isRight(c, 'docker run -D --name web "nginx"')).toBe(false);
    expect(normalize('chmod 755 a', true)).toBe('chmod 755 a');
  });
  it('fill: case, spaces and Arabic letter shapes', () => {
    const f = q('f', { kind: 'fill', accept: ['الذاكرة', 'RAM'] } as any);
    expect([' ram ', 'ذاكره', 'الذاكرة.', 'rom'].map((x) => isRight(f, x))).toEqual([true, true, true, false]);
  });
});

describe('quiz building', () => {
  const bank = Array.from({ length: 8 }, (_, i) => q(`q${i}`, { level: ((i % 3) + 1) as 1 }));
  const st = (id: string, last_ok: number, seen = 1) => [id, { question_id: id, seen, wrong: 1 - last_ok, last_ok, last_at: 1 }] as const;
  it('has no repeats and goes easy to hard', () => {
    const z = buildQuiz(bank, 6, new Map());
    expect(new Set(z.map((x) => x.id)).size).toBe(6);
    expect(z.map((x) => x.level)).toEqual([...z.map((x) => x.level)].sort());
  });
  it('after a fail brings the unseen questions and the wrong ones', () => {
    const stats = new Map([st('q0', 1), st('q1', 1), st('q2', 1), st('q3', 1), st('q4', 0), st('q5', 0)]);
    for (let i = 0; i < 20; i++) {
      const ids = buildQuiz(bank, 6, stats).map((x) => x.id);
      expect(ids).toEqual(expect.arrayContaining(['q4', 'q5', 'q6', 'q7']));
    }
  });
});

describe('placement', () => {
  const area = { id: 'a', ar: '', en: '', stage: 's1', questions: [q('1'), q('2'), q('3')] } as any;
  it('stops after two misses', () => {
    expect(areaFinished(area, [false])).toBe(false);
    expect(areaFinished(area, [false, false])).toBe(true);
    expect(areaFinished(area, [true, false, true])).toBe(true);
  });
  it('levels', () => expect([[true, true, true], [true, false, true], [false, false]].map((x) => areaResult(area, x).level)).toEqual(['known', 'partial', 'new']));
});

describe('streak and pace', () => {
  const now = new Date(2026, 11, 22, 9);
  const d = (day: string, seconds = 600, parts = 0) => ({ day, seconds, parts, reviews: 0 });
  it('today being empty does not break it, a missing day does', () => {
    expect(streak([d('2026-12-20'), d('2026-12-21')], now)).toBe(2);
    expect(streak([d('2026-12-20'), d('2026-12-21'), d('2026-12-22')], now)).toBe(3);
    expect(streak([d('2026-12-19'), d('2026-12-20')], now)).toBe(0);
  });
  it('a few seconds do not count, a finished part does', () => {
    expect(streak([d('2026-12-22', 20)], now)).toBe(0);
    expect(streak([d('2026-12-22', 20, 1)], now)).toBe(1);
  });
  it('crosses months', () => expect(lastDays([], new Date(2027, 0, 1), 3).map((x) => x.date.getDate())).toEqual([30, 31, 1]));
  it('uses the goal until there are 3 real days', () => {
    expect(pace([d('2026-12-21')], now, 60)).toEqual({ minutes: 60, measured: false });
    expect(pace([d('2026-12-20', 3600), d('2026-12-21', 3600), d('2026-12-22', 3600)], now, 30)).toEqual({ minutes: 60, measured: true });
  });
});

describe('levels', () => {
  const st = [stage('it', ['a']), stage('linux', ['a']), stage('docker', ['a']), stage('net', ['a'])];
  it('needs all the stages of a level', () => {
    expect(currentLevel(st, () => 0).level.id).toBe('start');
    expect(currentLevel(st, (id) => (id === 'linux' ? 1 : 0.99)).level.id).toBe('start');
    expect(currentLevel(st, (id) => (id === 'net' ? 0 : 1)).level.id).toBe('docker');
  });
});
