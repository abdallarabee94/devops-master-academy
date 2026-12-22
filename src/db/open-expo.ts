import * as SQLite from 'expo-sqlite';
import { migrate } from './migrations';
import { serialize } from './serialize';
import type { Db } from './types';

export async function openDb(): Promise<Db> {
  const s = await SQLite.openDatabaseAsync('academy.db');
  const db = serialize({
    exec: (sql) => s.execAsync(sql),
    run: async (sql, ...p) => (await s.runAsync(sql, p)).changes,
    all: <T,>(sql: string, ...p: (string | number | null)[]) => s.getAllAsync<T>(sql, p),
  });
  await migrate(db);
  return db;
}
