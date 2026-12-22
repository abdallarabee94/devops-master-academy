import { describe, expect, it } from 'vitest';
import { migrate, migrations } from '../src/db/migrations';
import { Repo } from '../src/db/repo';
import { newRepo, rawDb } from './helpers';

const res = (ok: number, bad: number) => [...Array(ok)].map((_, i) => ({ id: `g${i}`, ok: true })).concat([...Array(bad)].map((_, i) => ({ id: `b${i}`, ok: false })));

describe('migrations', () => {
  it('is safe to run twice and keeps data when a new version is added', async () => {
    const db = rawDb();
    await migrate(db);
    const repo = new Repo(db);
    await repo.addNote('it-01', 'ملاحظتي');
    await repo.completePart('it-01', 'read');
    await migrate(db);
    await migrate(db, [...migrations, 'ALTER TABLE notes ADD COLUMN color TEXT;']);
    const s = await repo.load();
    expect(s.notes[0].body).toBe('ملاحظتي');
    expect(s.progress.get('it-01')?.read_at).toBeTruthy();
    expect((await db.all<any>('PRAGMA user_version'))[0].user_version).toBe(migrations.length + 1);
  });
  it('leaves the old version alone when a migration fails', async () => {
    const db = rawDb();
    await migrate(db);
    await expect(migrate(db, [...migrations, 'CREATE TABLE extra (a); NOT SQL;'])).rejects.toThrow();
    expect((await db.all<any>('PRAGMA user_version'))[0].user_version).toBe(migrations.length);
    expect(await db.all("SELECT name FROM sqlite_master WHERE name = 'extra'")).toEqual([]);
  });
  it('refuses a database from a newer app', async () => {
    const db = rawDb();
    await db.exec('PRAGMA user_version = 99');
    await expect(migrate(db)).rejects.toThrow(/newer/);
  });
});

describe('attempts', () => {
  it('passes at the mark and not below it, and keeps every attempt', async () => {
    const { repo, clock } = await newRepo();
    expect((await repo.saveAttempt({ kind: 'lesson', ref: 'a', passMark: 80, results: res(4, 2) })).passed).toBe(false);
    let s = await repo.load();
    expect(s.progress.get('a')?.quiz_at).toBeNull();
    clock.t += 1000;
    expect((await repo.saveAttempt({ kind: 'lesson', ref: 'a', passMark: 80, results: res(4, 1) })).passed).toBe(true);
    clock.t += 1000;
    await repo.saveAttempt({ kind: 'lesson', ref: 'a', passMark: 80, results: res(1, 4) });
    s = await repo.load();
    expect(s.attempts.length).toBe(3);
    expect(s.progress.get('a')?.best_score).toBeCloseTo(0.8); // a later bad attempt doesn't lower it
    expect(s.progress.get('a')?.quiz_at).toBe(clock.t - 1000);
    expect(s.qstats.get('b0')).toMatchObject({ seen: 3, wrong: 3, last_ok: 0 });
  });
  it('an empty attempt never passes', async () => {
    const { repo } = await newRepo();
    expect((await repo.saveAttempt({ kind: 'lesson', ref: 'a', passMark: 0, results: [] })).passed).toBe(false);
  });
  it('placement answers do not touch question stats', async () => {
    const { repo } = await newRepo();
    await repo.saveAttempt({ kind: 'placement', ref: 'placement', passMark: 80, results: res(2, 1) });
    expect((await repo.load()).qstats.size).toBe(0);
  });
});

describe('study days', () => {
  it('adds time to the local day and counts a finished part once', async () => {
    const { repo } = await newRepo();
    await repo.addStudy(15); await repo.addStudy(15);
    await repo.completePart('a', 'read'); await repo.completePart('a', 'read');
    expect((await repo.load()).days).toEqual([{ day: '2026-12-22', seconds: 30, parts: 1, reviews: 0 }]);
  });
});

describe('backup', () => {
  async function filled() {
    const x = await newRepo();
    await x.repo.setSetting('theme', 'dark');
    await x.repo.completePart('a', 'read');
    await x.repo.setLabStep('a', 2, true);
    await x.repo.saveAttempt({ kind: 'lesson', ref: 'a', passMark: 80, results: res(5, 1) });
    await x.repo.addNote(null, "it's «نص» \n line 2");
    await x.repo.toggleFavorite('lesson', 'a', true);
    await x.repo.saveVideoTime('vid', 70, 600); await x.repo.setVideoDone('vid', true);
    await x.repo.addUserVideo('a', 'abcdefghijk', 't');
    return x;
  }
  it('restores everything on a new phone', async () => {
    const a = await filled();
    const file = JSON.parse(JSON.stringify(await a.repo.exportAll()));
    const b = await newRepo();
    await b.repo.addNote(null, 'old');
    await b.repo.importAll(file);
    expect(await b.repo.load()).toEqual(await a.repo.load());
  });
  it('changes nothing when the file is wrong, newer, or broken half way', async () => {
    const a = await filled();
    const before = await a.repo.load();
    await expect(a.repo.importAll({ hello: 1 })).rejects.toThrow('not-a-backup');
    await expect(a.repo.importAll(null)).rejects.toThrow('not-a-backup');
    const file = await a.repo.exportAll();
    await expect(a.repo.importAll({ ...file, schema: 99 })).rejects.toThrow('newer-backup');
    await expect(a.repo.importAll({ ...file, tables: { ...file.tables, notes: [{ id: 1, body: null as any }] } })).rejects.toThrow();
    expect(await a.repo.load()).toEqual(before);
  });
  it('reset removes everything', async () => {
    const a = await filled();
    await a.repo.resetAll();
    expect((await a.repo.load()).attempts).toEqual([]);
  });
});
