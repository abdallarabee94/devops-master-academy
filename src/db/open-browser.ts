import initSqlJs, { type Database } from 'sql.js';
import wasm from 'sql.js/dist/sql-wasm-browser.wasm';
import { Asset } from 'expo-asset';
import { migrate } from './migrations';
import { serialize } from './serialize';
import type { Db } from './types';

/**
 * The browser version. SQLite runs in memory and the whole file is kept in the browser's own storage (IndexedDB) after
 * every change. It needs no special server headers, so it works on any plain hosting, and the YouTube player keeps working.
 */
const FILE = 'academy.db';
const idb = new Promise<IDBDatabase>((ok, no) => {
  if (typeof indexedDB === 'undefined') { no(new Error('المتصفح ده مش سامح بحفظ البيانات')); return; }
  const r = indexedDB.open('devops-academy', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('files');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error ?? new Error('المتصفح ده مش سامح بحفظ البيانات'));
});
idb.catch(() => undefined); // reported when the app opens the data
async function store<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const t = (await idb).transaction('files', mode, { durability: 'strict' });
  return new Promise<T>((ok, no) => {
    const r = fn(t.objectStore('files'));
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => no(t.error ?? r.error ?? new Error('الحفظ في المتصفح ما كملش'));
  });
}

/** Two open tabs would write over each other, so only one owns the data. The newest one takes it. */
let owner = true;
let lost: () => void = () => undefined;
export const onLostTab = (fn: () => void) => { lost = fn; if (!owner) fn(); };
async function own() {
  if (!navigator.locks) return;
  const tell = new BroadcastChannel('devops-academy');
  tell.onmessage = async (e) => { // another tab wants the data: finish the last save, then let go
    if (e.data !== 'mine' || !owner) return;
    owner = false; await saving.catch(() => undefined); release(); lost();
  };
  tell.postMessage('mine');
  let release: () => void = () => undefined;
  await new Promise<void>((ok) => {
    void navigator.locks.request('devops-academy', () => { ok(); return new Promise<void>((done) => { release = done; }); });
  });
}

let saving: Promise<void> = Promise.resolve();
export async function openDb(): Promise<Db> {
  await own();
  const SQL = await initSqlJs({ locateFile: () => Asset.fromModule(wasm).uri });
  const old = await store<Uint8Array | undefined>('readonly', (s) => s.get(FILE));
  const s: Database = new SQL.Database(old);
  void navigator.storage?.persist?.().catch(() => undefined); // asks the browser not to clear it to free space

  let depth = 0;
  const save = async () => {
    if (!owner) throw new Error('التطبيق مفتوح في تاب تاني');
    const bytes = s.export();
    saving = store('readwrite', (f) => f.put(bytes, FILE)).then(() => undefined);
    await saving;
  };
  const db = serialize({
    exec: async (sql) => {
      s.exec(sql);
      if (sql === 'BEGIN') depth = 1;
      if (sql === 'COMMIT' || sql === 'ROLLBACK') depth = 0;
      if (!depth && sql !== 'ROLLBACK') await save();
    },
    run: async (sql, ...p) => {
      s.run(sql, p);
      const n = s.getRowsModified();
      if (!depth) await save();
      return n;
    },
    all: async <T,>(sql: string, ...p: (string | number | null)[]) => {
      const q = s.prepare(sql, p);
      try { const rows: T[] = []; while (q.step()) rows.push(q.getAsObject() as T); return rows; } finally { q.free(); }
    },
  });
  await migrate(db);
  return db;
}
