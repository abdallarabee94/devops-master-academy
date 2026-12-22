import type { Db } from './types';

/**
 * Each entry moves the database one version up. Never edit an entry that was released:
 * add a new one at the end, so an app update keeps the learner's data.
 */
export const migrations: string[] = [
  `
  CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  CREATE TABLE lesson_progress (
    lesson_id TEXT PRIMARY KEY NOT NULL,
    opened_at INTEGER, last_opened_at INTEGER, last_part TEXT,
    read_at INTEGER, video_at INTEGER, lab_at INTEGER, quiz_at INTEGER,
    best_score REAL, confidence INTEGER
  );
  CREATE TABLE lab_steps (lesson_id TEXT NOT NULL, step INTEGER NOT NULL, done_at INTEGER NOT NULL, PRIMARY KEY (lesson_id, step));
  CREATE TABLE attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, ref_id TEXT NOT NULL,
    correct INTEGER NOT NULL, total INTEGER NOT NULL, passed INTEGER NOT NULL,
    created_at INTEGER NOT NULL, detail TEXT NOT NULL
  );
  CREATE INDEX attempts_ref ON attempts (kind, ref_id, created_at);
  CREATE TABLE question_stats (question_id TEXT PRIMARY KEY NOT NULL, seen INTEGER NOT NULL, wrong INTEGER NOT NULL, last_ok INTEGER NOT NULL, last_at INTEGER NOT NULL);
  CREATE TABLE notes (id INTEGER PRIMARY KEY AUTOINCREMENT, lesson_id TEXT, body TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
  CREATE TABLE favorites (kind TEXT NOT NULL, ref_id TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (kind, ref_id));
  CREATE TABLE video_progress (video_id TEXT PRIMARY KEY NOT NULL, seconds INTEGER NOT NULL DEFAULT 0, duration INTEGER NOT NULL DEFAULT 0, done_at INTEGER, updated_at INTEGER NOT NULL);
  CREATE TABLE user_videos (id INTEGER PRIMARY KEY AUTOINCREMENT, lesson_id TEXT NOT NULL, video_id TEXT NOT NULL, title TEXT NOT NULL, created_at INTEGER NOT NULL);
  CREATE TABLE study_days (day TEXT PRIMARY KEY NOT NULL, seconds INTEGER NOT NULL DEFAULT 0, parts INTEGER NOT NULL DEFAULT 0);
  `,
  // 2: review cards, days off, awards, projects, photos and the learner's own content
  `
  ALTER TABLE study_days ADD COLUMN reviews INTEGER NOT NULL DEFAULT 0;
  CREATE TABLE cards (id INTEGER PRIMARY KEY AUTOINCREMENT, lesson_id TEXT, front TEXT NOT NULL, back TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
  CREATE TABLE card_state (card_id TEXT PRIMARY KEY NOT NULL, step INTEGER NOT NULL DEFAULT 0, due TEXT, first_day TEXT, hard INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL DEFAULT 0, lapses INTEGER NOT NULL DEFAULT 0, last_at INTEGER);
  CREATE TABLE days_off (day TEXT PRIMARY KEY NOT NULL);
  CREATE TABLE awards (id TEXT PRIMARY KEY NOT NULL, at INTEGER NOT NULL);
  CREATE TABLE projects (project_id TEXT PRIMARY KEY NOT NULL, started_at INTEGER NOT NULL, done_at INTEGER, url TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', score INTEGER);
  CREATE TABLE project_steps (project_id TEXT NOT NULL, step INTEGER NOT NULL, done_at INTEGER NOT NULL, PRIMARY KEY (project_id, step));
  CREATE TABLE photos (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, ref_id TEXT NOT NULL, data TEXT NOT NULL, created_at INTEGER NOT NULL);
  CREATE INDEX photos_ref ON photos (kind, ref_id);
  CREATE TABLE user_content (id TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL, json TEXT NOT NULL, updated_at INTEGER NOT NULL);
  `,
];

/** Tables that go in a backup, with the columns a restore may write. */
export const backupTables: Record<string, string[]> = {
  settings: ['key', 'value'],
  lesson_progress: ['lesson_id', 'opened_at', 'last_opened_at', 'last_part', 'read_at', 'video_at', 'lab_at', 'quiz_at', 'best_score', 'confidence'],
  lab_steps: ['lesson_id', 'step', 'done_at'],
  attempts: ['id', 'kind', 'ref_id', 'correct', 'total', 'passed', 'created_at', 'detail'],
  question_stats: ['question_id', 'seen', 'wrong', 'last_ok', 'last_at'],
  notes: ['id', 'lesson_id', 'body', 'created_at', 'updated_at'],
  favorites: ['kind', 'ref_id', 'created_at'],
  video_progress: ['video_id', 'seconds', 'duration', 'done_at', 'updated_at'],
  user_videos: ['id', 'lesson_id', 'video_id', 'title', 'created_at'],
  study_days: ['day', 'seconds', 'parts', 'reviews'],
  cards: ['id', 'lesson_id', 'front', 'back', 'created_at', 'updated_at'],
  card_state: ['card_id', 'step', 'due', 'first_day', 'hard', 'seen', 'lapses', 'last_at'],
  days_off: ['day'],
  awards: ['id', 'at'],
  projects: ['project_id', 'started_at', 'done_at', 'url', 'notes', 'score'],
  project_steps: ['project_id', 'step', 'done_at'],
  photos: ['id', 'kind', 'ref_id', 'data', 'created_at'],
  user_content: ['id', 'kind', 'json', 'updated_at'],
};

export async function migrate(db: Db, list: string[] = migrations): Promise<number> {
  const [{ user_version: from }] = await db.all<{ user_version: number }>('PRAGMA user_version');
  if (from > list.length) throw new Error(`database version ${from} is newer than this app (${list.length})`);
  for (let v = from; v < list.length; v++) {
    await db.tx(async (t) => {
      await t.exec(list[v]);
      await t.exec(`PRAGMA user_version = ${v + 1}`);
    });
  }
  return list.length;
}
