import { call, inShell } from '../native/host.web';
import { onLostTab, openDb as openBrowser } from './open-browser';
export { onLostTab };
import { migrate } from './migrations';
import { serialize } from './serialize';
import type { Db, P } from './types';

/** In the APK the data is in a real SQLite file in the app's private storage; in a browser see open-browser.ts. */
export async function openDb(): Promise<Db> {
  if (!inShell) return openBrowser();
  const db = serialize({
    // Android runs one statement per call. No statement in the app has a ";" inside a value.
    exec: async (sql) => { for (const s of sql.split(';')) if (s.trim()) call('exec', s.trim()); },
    run: async (sql, ...p) => call<number>('run', sql, p),
    all: async <T,>(sql: string, ...p: P[]) => call<T[]>('all', sql, p),
  });
  await migrate(db);
  return db;
}
