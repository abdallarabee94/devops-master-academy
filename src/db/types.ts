export type P = string | number | null;
/** The few calls the app needs, so the same code runs on expo-sqlite and in tests. */
export interface Db {
  exec(sql: string): Promise<void>;
  run(sql: string, ...params: P[]): Promise<number>;
  all<T>(sql: string, ...params: P[]): Promise<T[]>;
  /** Everything done through `t` is saved together or not at all. */
  tx(fn: (t: Db) => Promise<void>): Promise<void>;
}
