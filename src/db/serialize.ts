import type { Db } from './types';

/** Runs one call at a time, so two quick taps can't land inside each other's transaction. */
export function serialize(raw: Omit<Db, 'tx'>): Db {
  const inner: Db = { ...raw, tx: (fn) => fn(inner) };
  let tail: Promise<unknown> = Promise.resolve();
  const queue = <T,>(fn: () => Promise<T>): Promise<T> => {
    const p = tail.then(fn);
    tail = p.catch(() => undefined);
    return p;
  };
  return {
    exec: (sql) => queue(() => raw.exec(sql)),
    run: (sql, ...p) => queue(() => raw.run(sql, ...p)),
    all: (sql, ...p) => queue(() => raw.all(sql, ...p)),
    tx: (fn) => queue(async () => {
      await raw.exec('BEGIN');
      try { await fn(inner); } catch (e) { await raw.exec('ROLLBACK'); throw e; }
      await raw.exec('COMMIT');
    }),
  };
}
