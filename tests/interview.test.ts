import { describe, expect, it } from 'vitest';
import { interview, interviewById, lessonById } from '../src/content';
import { marks, mocks, pick, prepPlan } from '../src/domain/interview';

describe('interviews', () => {
  const at = (id: number, ref: string, rows: { id: string; ok: boolean }[]) => ({ id, kind: 'interview' as const, ref_id: ref, correct: 0, total: rows.length, passed: 0, created_at: id, detail: JSON.stringify(rows) });
  it('has unique questions, each with a real lesson behind it', () => {
    const qs = interview.flatMap((a) => a.items);
    expect(qs.length).toBeGreaterThanOrEqual(130); expect(new Set(qs.map((q) => q.q)).size).toBe(qs.length); expect(interviewById.size).toBe(qs.length);
    for (const q of qs) expect(lessonById.has(q.r)).toBe(true);
  });
  it('keeps the newest mark for each question', () => {
    const m = marks([at(2, 'study', [{ id: 'iv-git-1', ok: true }]), at(1, 'mock', [{ id: 'iv-git-1', ok: false }, { id: 'iv-git-2', ok: false }])]);
    expect(m.get('iv-git-1')!.ok).toBe(true); expect(m.get('iv-git-2')!.ok).toBe(false); expect(mocks([at(2, 'study', []), at(1, 'mock', [])])).toHaveLength(1);
  });
  it('picks different areas, no repeats, never above the level, and asks about you first', () => {
    for (const level of [1, 2, 3] as const) { const q = pick(interview, level, 12, new Map()); expect(q).toHaveLength(12); expect(new Set(q.map((x) => x.id)).size).toBe(12); expect(new Set(q.map((x) => x.area)).size).toBe(12); expect(q[0].area).toBe('soft'); expect(q.every((x) => x.l <= level)).toBe(true); }
    expect(pick(interview.filter((a) => a.id === 'git'), 1, 50, new Map()).length).toBe(interview.find((a) => a.id === 'git')!.items.filter((x) => x.l === 1).length);
  });
  it('brings a missed question back before one that went well', () => {
    const git = interview.filter((a) => a.id === 'git'), one = git[0].items.filter((x) => x.l === 1), m = new Map(one.map((x, i) => [x.id, { ok: i !== 3, at: 1 }]));
    expect(pick(git, 1, 1, m)[0].id).toBe(one[3].id);
  });
  it('plans every area before the interview and ends with a mock', () => {
    for (const n of [3, 7, 14, 30]) { const p = prepPlan(interview, 2, '2026-12-23', n, new Map()); expect(p).toHaveLength(n); expect(new Set(p.flatMap((d) => d.areas.map((a) => a.id))).size).toBe(interview.length); expect(p.at(-1)!.mock).toBe(true); expect(p.every((d) => d.mock || d.areas.length)).toBe(true); }
    const git = interview.find((a) => a.id === 'git')!; const m = new Map(git.items.map((x) => [x.id, { ok: true, at: 1 }]));
    expect(prepPlan(interview, 3, '2026-12-23', 14, m)[0].areas.some((a) => a.id === 'git')).toBe(false);
  });
});
