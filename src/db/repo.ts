import type { Db, P } from './types';
import { backupTables, migrations } from './migrations';

export type Part = 'read' | 'video' | 'lab' | 'quiz';
export interface LessonProgress {
  lesson_id: string; opened_at: number | null; last_opened_at: number | null; last_part: Part | null;
  read_at: number | null; video_at: number | null; lab_at: number | null; quiz_at: number | null;
  best_score: number | null; confidence: number | null;
}
export interface Attempt { id: number; kind: 'lesson' | 'stage' | 'full' | 'placement' | 'interview'; ref_id: string; correct: number; total: number; passed: number; created_at: number; detail: string }
export interface QStat { question_id: string; seen: number; wrong: number; last_ok: number; last_at: number }
export interface Note { id: number; lesson_id: string | null; body: string; created_at: number; updated_at: number }
export interface Fav { kind: 'lesson' | 'video' | 'command'; ref_id: string; created_at: number }
export interface VideoProgress { video_id: string; seconds: number; duration: number; done_at: number | null; updated_at: number }
export interface UserVideo { id: number; lesson_id: string; video_id: string; title: string; created_at: number }
export interface StudyDay { day: string; seconds: number; parts: number; reviews: number }
export interface OwnCard { id: number; lesson_id: string | null; front: string; back: string; created_at: number; updated_at: number }
export interface CardState { card_id: string; step: number; due: string | null; first_day: string | null; hard: number; seen: number; lapses: number; last_at: number | null }
export interface ProjectRow { project_id: string; started_at: number; done_at: number | null; url: string; notes: string; score: number | null }
export interface PhotoRef { id: number; kind: 'note' | 'lab' | 'project' | 'file:note' | 'file:project'; ref_id: string; created_at: number; /** The start of a file's data, which holds its name and size. */ head: string | null }
export interface UserContent { id: string; kind: 'lesson' | 'stage' | 'project'; json: string; updated_at: number }

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export interface Backup { app: 'devops-master-academy'; schema: number; exported_at: number; tables: Record<string, Record<string, P>[]> }

export class Repo {
  constructor(private db: Db, private now: () => number = Date.now) {}

  // ---- reading everything the screens need
  async load() {
    const a = <T>(t: string, order = '') => this.db.all<T>(`SELECT * FROM ${t} ${order}`);
    const settings = Object.fromEntries((await a<{ key: string; value: string }>('settings')).map((r) => [r.key, r.value]));
    return {
      settings,
      progress: new Map((await a<LessonProgress>('lesson_progress')).map((r) => [r.lesson_id, r])),
      labSteps: groupSteps(await a<{ lesson_id: string; step: number }>('lab_steps')),
      attempts: await a<Attempt>('attempts', 'ORDER BY created_at DESC, id DESC'),
      qstats: new Map((await a<QStat>('question_stats')).map((r) => [r.question_id, r])),
      notes: await a<Note>('notes', 'ORDER BY updated_at DESC'),
      favorites: await a<Fav>('favorites', 'ORDER BY created_at DESC'),
      videos: new Map((await a<VideoProgress>('video_progress')).map((r) => [r.video_id, r])),
      userVideos: await a<UserVideo>('user_videos', 'ORDER BY id'),
      days: await a<StudyDay>('study_days', 'ORDER BY day'),
      cards: await a<OwnCard>('cards', 'ORDER BY id DESC'),
      cardState: new Map((await a<CardState>('card_state')).map((r) => [r.card_id, r])),
      daysOff: new Set((await a<{ day: string }>('days_off')).map((r) => r.day)),
      awards: new Map((await a<{ id: string; at: number }>('awards')).map((r) => [r.id, r.at])),
      projects: new Map((await a<ProjectRow>('projects')).map((r) => [r.project_id, r])),
      projectSteps: groupSteps((await a<{ project_id: string; step: number }>('project_steps')).map((r) => ({ lesson_id: r.project_id, step: r.step }))),
      // The pictures themselves are read only when they are on screen.
      photos: await this.db.all<PhotoRef>("SELECT id, kind, ref_id, created_at, CASE WHEN kind LIKE 'file:%' THEN substr(data, 1, 1500) END AS head FROM photos ORDER BY id"),
      userContent: await a<UserContent>('user_content', 'ORDER BY id'),
    };
  }

  // Android 10 and older carry an SQLite without "ON CONFLICT DO UPDATE", so an upsert here is two plain statements.
  setSetting(key: string, value: string) {
    return this.db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', key, value);
  }

  // ---- lessons
  async openLesson(id: string, part: Part) {
    const t = this.now();
    await this.db.run('INSERT OR IGNORE INTO lesson_progress (lesson_id, opened_at) VALUES (?, ?)', id, t);
    await this.db.run('UPDATE lesson_progress SET last_opened_at = ?, last_part = ? WHERE lesson_id = ?', t, part, id);
  }
  /** Marks a part done once; a second call keeps the first date and adds no activity. */
  async completePart(id: string, part: Part) {
    const t = this.now();
    const col = `${part}_at`;
    await this.db.run('INSERT OR IGNORE INTO lesson_progress (lesson_id, opened_at, last_opened_at, last_part) VALUES (?, ?, ?, ?)', id, t, t, part);
    const changed = await this.db.run(`UPDATE lesson_progress SET ${col} = ? WHERE lesson_id = ? AND ${col} IS NULL`, t, id);
    if (changed) await this.addStudy(0, 1);
  }
  setConfidence(id: string, v: number) {
    return this.db.run('UPDATE lesson_progress SET confidence = ? WHERE lesson_id = ?', v, id);
  }
  setLabStep(id: string, step: number, done: boolean) {
    return done
      ? this.db.run('INSERT OR IGNORE INTO lab_steps (lesson_id, step, done_at) VALUES (?, ?, ?)', id, step, this.now())
      : this.db.run('DELETE FROM lab_steps WHERE lesson_id = ? AND step = ?', id, step);
  }

  // ---- quizzes
  async saveAttempt(a: { kind: Attempt['kind']; ref: string; passMark: number; results: { id: string; ok: boolean; got?: number[]; mine?: string }[] }) {
    const t = this.now();
    const correct = a.results.filter((r) => r.ok).length;
    const total = a.results.length;
    const score = total ? correct / total : 0;
    const passed = total > 0 && score * 100 >= a.passMark;
    await this.db.tx(async (t0) => {
      await t0.run('INSERT INTO attempts (kind, ref_id, correct, total, passed, created_at, detail) VALUES (?, ?, ?, ?, ?, ?, ?)',
        a.kind, a.ref, correct, total, passed ? 1 : 0, t, JSON.stringify(a.results));
      if (a.kind !== 'placement' && a.kind !== 'interview') {
        for (const r of a.results) {
          await t0.run('INSERT OR IGNORE INTO question_stats (question_id, seen, wrong, last_ok, last_at) VALUES (?, 0, 0, 0, 0)', r.id);
          await t0.run('UPDATE question_stats SET seen = seen + 1, wrong = wrong + ?, last_ok = ?, last_at = ? WHERE question_id = ?', r.ok ? 0 : 1, r.ok ? 1 : 0, t, r.id);
        }
      }
      if (a.kind === 'lesson') {
        await t0.run('INSERT OR IGNORE INTO lesson_progress (lesson_id, opened_at, last_opened_at, last_part) VALUES (?, ?, ?, ?)', a.ref, t, t, 'quiz');
        await t0.run('UPDATE lesson_progress SET best_score = MAX(COALESCE(best_score, 0), ?) WHERE lesson_id = ?', score, a.ref);
        if (passed) await new Repo(t0, this.now).completePart(a.ref, 'quiz');
      }
    });
    return { correct, total, score, passed };
  }

  // ---- notes, favourites, videos
  addNote(lessonId: string | null, body: string) {
    const t = this.now();
    return this.db.run('INSERT INTO notes (lesson_id, body, created_at, updated_at) VALUES (?, ?, ?, ?)', lessonId, body, t, t);
  }
  updateNote(id: number, body: string) { return this.db.run('UPDATE notes SET body = ?, updated_at = ? WHERE id = ?', body, this.now(), id); }
  deleteNote(id: number) {
    return this.db.tx(async (t) => { await t.run('DELETE FROM notes WHERE id = ?', id); await t.run("DELETE FROM photos WHERE kind IN ('note', 'file:note') AND ref_id = ?", String(id)); });
  }
  toggleFavorite(kind: Fav['kind'], ref: string, on: boolean) {
    return on
      ? this.db.run('INSERT OR IGNORE INTO favorites (kind, ref_id, created_at) VALUES (?, ?, ?)', kind, ref, this.now())
      : this.db.run('DELETE FROM favorites WHERE kind = ? AND ref_id = ?', kind, ref);
  }
  async saveVideoTime(id: string, seconds: number, duration: number) {
    const t = this.now();
    await this.db.run('INSERT OR IGNORE INTO video_progress (video_id, updated_at) VALUES (?, ?)', id, t);
    await this.db.run('UPDATE video_progress SET seconds = ?, duration = MAX(duration, ?), updated_at = ? WHERE video_id = ?', Math.round(seconds), Math.round(duration), t, id);
  }
  async setVideoDone(id: string, done: boolean) {
    const t = this.now();
    await this.db.run('INSERT OR IGNORE INTO video_progress (video_id, updated_at) VALUES (?, ?)', id, t);
    await this.db.run('UPDATE video_progress SET done_at = ?, updated_at = ? WHERE video_id = ?', done ? t : null, t, id);
  }
  addUserVideo(lessonId: string, videoId: string, title: string) {
    return this.db.run('INSERT INTO user_videos (lesson_id, video_id, title, created_at) VALUES (?, ?, ?, ?)', lessonId, videoId, title, this.now());
  }
  deleteUserVideo(id: number) { return this.db.run('DELETE FROM user_videos WHERE id = ?', id); }

  // ---- review cards
  addCard(lessonId: string | null, front: string, back: string) {
    const t = this.now();
    return this.db.run('INSERT INTO cards (lesson_id, front, back, created_at, updated_at) VALUES (?, ?, ?, ?, ?)', lessonId, front, back, t, t);
  }
  updateCard(id: number, front: string, back: string) { return this.db.run('UPDATE cards SET front = ?, back = ?, updated_at = ? WHERE id = ?', front, back, this.now(), id); }
  deleteCard(id: number) {
    return this.db.tx(async (t) => { await t.run('DELETE FROM cards WHERE id = ?', id); await t.run('DELETE FROM card_state WHERE card_id = ?', `u:${id}`); });
  }
  async setCardHard(id: string, hard: boolean) {
    await this.db.run('INSERT OR IGNORE INTO card_state (card_id) VALUES (?)', id);
    await this.db.run('UPDATE card_state SET hard = ? WHERE card_id = ?', hard ? 1 : 0, id);
  }
  /** `next` is where the card goes after this answer, see domain/cards.ts. */
  async reviewCard(id: string, next: { step: number; due: string; lapse: boolean }) {
    const t = this.now();
    const day = dayKey(new Date(t));
    await this.db.tx(async (d) => {
      await d.run('INSERT OR IGNORE INTO card_state (card_id) VALUES (?)', id);
      await d.run('UPDATE card_state SET step = ?, due = ?, first_day = COALESCE(first_day, ?), seen = seen + 1, lapses = lapses + ?, last_at = ? WHERE card_id = ?', next.step, next.due, day, next.lapse ? 1 : 0, t, id);
      await d.run('INSERT OR IGNORE INTO study_days (day) VALUES (?)', day);
      await d.run('UPDATE study_days SET reviews = reviews + 1 WHERE day = ?', day);
    });
  }

  // ---- plan, awards, projects, photos
  setDayOff(day: string, off: boolean) {
    return off ? this.db.run('INSERT OR IGNORE INTO days_off (day) VALUES (?)', day) : this.db.run('DELETE FROM days_off WHERE day = ?', day);
  }
  async addAwards(ids: string[]) { for (const id of ids) await this.db.run('INSERT OR IGNORE INTO awards (id, at) VALUES (?, ?)', id, this.now()); }
  startProject(id: string) { return this.db.run('INSERT OR IGNORE INTO projects (project_id, started_at) VALUES (?, ?)', id, this.now()); }
  async setProjectStep(id: string, step: number, done: boolean) {
    await this.startProject(id);
    return done
      ? this.db.run('INSERT OR IGNORE INTO project_steps (project_id, step, done_at) VALUES (?, ?, ?)', id, step, this.now())
      : this.db.run('DELETE FROM project_steps WHERE project_id = ? AND step = ?', id, step);
  }
  async saveProject(id: string, url: string, notes: string) {
    await this.startProject(id);
    return this.db.run('UPDATE projects SET url = ?, notes = ? WHERE project_id = ?', url, notes, id);
  }
  async finishProject(id: string, score: number) {
    await this.startProject(id);
    const changed = await this.db.run('UPDATE projects SET done_at = COALESCE(done_at, ?), score = ? WHERE project_id = ?', this.now(), score, id);
    if (changed) await this.addStudy(0, 1);
  }
  reopenProject(id: string) { return this.db.run('UPDATE projects SET done_at = NULL, score = NULL WHERE project_id = ?', id); }
  addPhoto(kind: PhotoRef['kind'], ref: string, data: string) { return this.db.run('INSERT INTO photos (kind, ref_id, data, created_at) VALUES (?, ?, ?, ?)', kind, ref, data, this.now()); }
  async photo(id: number) { return (await this.db.all<{ data: string }>('SELECT data FROM photos WHERE id = ?', id))[0]?.data ?? null; }
  deletePhoto(id: number) { return this.db.run('DELETE FROM photos WHERE id = ?', id); }
  saveContent(id: string, kind: UserContent['kind'], json: string) { return this.db.run('INSERT OR REPLACE INTO user_content (id, kind, json, updated_at) VALUES (?, ?, ?, ?)', id, kind, json, this.now()); }
  deleteContent(id: string) { return this.db.run('DELETE FROM user_content WHERE id = ?', id); }

  // ---- study time
  async addStudy(seconds: number, parts = 0) {
    const day = dayKey(new Date(this.now()));
    await this.db.run('INSERT OR IGNORE INTO study_days (day) VALUES (?)', day);
    await this.db.run('UPDATE study_days SET seconds = seconds + ?, parts = parts + ? WHERE day = ?', seconds, parts, day);
  }

  // ---- backup
  async exportAll(): Promise<Backup> {
    const tables: Backup['tables'] = {};
    for (const [t, cols] of Object.entries(backupTables)) tables[t] = await this.db.all(`SELECT ${cols.join(', ')} FROM ${t}`);
    return { app: 'devops-master-academy', schema: migrations.length, exported_at: this.now(), tables };
  }
  /** Replaces everything with the backup, or changes nothing if the file is not right. */
  async importAll(raw: unknown) {
    const b = raw as Backup;
    if (!b || b.app !== 'devops-master-academy' || typeof b.schema !== 'number' || !b.tables || typeof b.tables !== 'object') throw new Error('not-a-backup');
    if (b.schema > migrations.length) throw new Error('newer-backup');
    await this.db.tx(async (db) => {
      for (const [t, cols] of Object.entries(backupTables)) {
        await db.run(`DELETE FROM ${t}`);
        for (const row of b.tables[t] ?? []) {
          const use = cols.filter((c) => row[c] !== undefined);
          await db.run(`INSERT INTO ${t} (${use.join(', ')}) VALUES (${use.map(() => '?').join(', ')})`, ...use.map((c) => row[c]));
        }
      }
    });
  }
  async resetAll() {
    await this.db.tx(async (db) => { for (const t of Object.keys(backupTables)) await db.run(`DELETE FROM ${t}`); });
  }
}

function groupSteps(rows: { lesson_id: string; step: number }[]) {
  const m = new Map<string, Set<number>>();
  for (const r of rows) m.set(r.lesson_id, (m.get(r.lesson_id) ?? new Set()).add(r.step));
  return m;
}
export type Snapshot = Awaited<ReturnType<Repo['load']>>;
