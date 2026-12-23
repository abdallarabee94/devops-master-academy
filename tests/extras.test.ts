import { describe, expect, it } from 'vitest';
import { lessons } from '../src/content';
import { body, head, safeName, sizeText, wrap } from '../src/domain/attach';
import { cut, maxSpoken, spoken } from '../src/domain/speech';
import { planReminders } from '../src/domain/reminders';
import { newRepo } from './helpers';

describe('listening', () => {
  it('has something short to say for every lesson, and never code marks', () => {
    for (const l of lessons) {
      const parts = spoken(l), lines = parts.flatMap((p) => p.lines);
      expect(parts.length, l.id).toBeGreaterThan(4);
      for (const x of lines) { expect(x.length, x).toBeLessThanOrEqual(maxSpoken); expect(x, l.id).not.toMatch(/[`*<>|{}]/); expect(x).toMatch(/[\p{L}\p{N}]/u); }
    }
  });
  it('cuts long text at the end of a sentence and loses no word', () => {
    const s = 'دي جملة طويلة شوية عشان التجربة. '.repeat(20).trim(), out = cut(s);
    expect(out.join(' ')).toBe(s); expect(out.every((x) => x.endsWith('.'))).toBe(true);
    expect(cut('x'.repeat(500)).join('')).toBe('x'.repeat(500));
    expect(cut(' `` ** ')).toEqual([]);
  });
});
describe('attached files', () => {
  const data = `data:application/pdf;base64,${Buffer.from('hello').toString('base64')}`;
  it('keeps the name, kind and size in the first part of the data', () => {
    const w = wrap('تقرير المشروع; v1.pdf', data);
    expect(head(w.slice(0, 1500))).toEqual({ name: 'تقرير المشروع; v1.pdf', mime: 'application/pdf', size: 5 });
    expect(Buffer.from(body(w), 'base64').toString()).toBe('hello');
    const long = wrap(`${'م'.repeat(300)}.tar.gz`, data);
    expect(head(long.slice(0, 1500))!.name.endsWith('.gz')).toBe(true);
    expect(head(wrap('a.txt', 'data:application/octet-stream;base64,'))!.size).toBe(0);
    expect(head(null)).toBeNull(); expect(head('data:image/jpeg;base64,xx')).toBeNull();
  });
  it('makes names safe', () => { expect(safeName('../../etc/passwd')).not.toMatch(/[/\\]|^\./); expect(safeName('')).toBe('file'); expect(safeName('😀'.repeat(60) + '.md')).toMatch(/\.md$/); expect(() => encodeURIComponent(safeName(`x${'😀'.repeat(60)}.md`))).not.toThrow(); expect(sizeText(2_500_000)).toBe('2.5 MB'); });
  it('is listed without its data, and goes with its note', async () => {
    const { repo } = await newRepo();
    await repo.addNote(null, 'n');
    const id = String((await repo.load()).notes[0].id);
    await repo.addPhoto('file:note', id, wrap('a.pdf', data)); await repo.addPhoto('note', id, 'data:image/jpeg;base64,xx'); await repo.addPhoto('file:project', id, wrap('b.pdf', data));
    const s = await repo.load();
    expect(s.photos.map((p) => head(p.head)?.name)).toEqual(['a.pdf', undefined, 'b.pdf']);
    await repo.deleteNote(+id);
    expect((await repo.load()).photos.map((p) => p.kind)).toEqual(['file:project']);
  });
});
describe('reminders for exams and projects', () => {
  const day = (i: number) => ({ date: new Date(2026, 11, 22 + i), key: `d${i}`, off: false, tasks: [] });
  const go = (open?: boolean) => planReminders({ r: { on: true, time: '20:00', lesson: true, review: false, weekly: false, open }, plan: Array.from({ length: 30 }, (_, i) => day(i)), due: [], now: new Date(2026, 11, 22, 9).getTime(), openProject: 'P', exam: { ar: 'Docker', en: 'Docker' }, studiedToday: false, t: (a: string) => a } as never).map((x) => x.body);
  it('names the exam and the project on different days, and can be turned off', () => {
    const on = go();
    expect(on[0]).toContain('امتحان مرحلة Docker'); expect(on[2]).toContain('مشروعك المفتوح'); expect(on[1]).not.toMatch(/امتحان|مشروع/);
    expect(go(false).join()).not.toMatch(/امتحان|مشروعك/);
  });
});
