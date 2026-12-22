/**
 * The APK built by android-shell/ shows this same app in the phone's WebView and answers these calls from Java.
 * In a normal browser `host` is null and each caller falls back to what the browser offers.
 * The token is only in our own page, so a page inside a frame (the YouTube player) can't use the calls.
 */
interface JavaHost { call(token: string, method: string, args: string): string }
const g = globalThis as unknown as { DmaHost?: JavaHost; __dma?: { reply(id: number, v: unknown, e?: string): void; back(): boolean; go(path: string): void } };
const token = typeof document === 'undefined' ? null : document.querySelector<HTMLMetaElement>('meta[name="dma-token"]')?.content ?? null;
const java = g.DmaHost && token ? g.DmaHost : null;
export const inShell = java !== null;

/** Answers at once. */
export function call<T = void>(method: string, ...args: unknown[]): T {
  const r = JSON.parse(java!.call(token!, method, JSON.stringify(args))) as { v?: T; e?: string };
  if (r.e !== undefined) throw new Error(r.e);
  return r.v as T;
}
const waiting = new Map<number, { ok: (v: never) => void; no: (e: Error) => void }>();
let last = 0;
/** For anything that waits for the person: a file picker, a question, a permission. */
export function ask<T>(method: string, ...args: unknown[]): Promise<T> {
  return new Promise<T>((ok, no) => {
    const id = ++last;
    waiting.set(id, { ok, no });
    try { call(method, id, ...args); } catch (e) { waiting.delete(id); no(e as Error); }
  });
}
let onBack: () => boolean = () => false;
export const setBack = (fn: () => boolean) => { onBack = fn; };
let onGo: (path: string) => void = () => undefined;
/** Where a tapped reminder leads while the app is already open. */
export const setGo = (fn: (path: string) => void) => { onGo = fn; };
if (inShell) {
  g.__dma = {
    reply(id, v, e) { const w = waiting.get(id); waiting.delete(id); if (e) w?.no(new Error(e)); else w?.ok(v as never); },
    back: () => onBack(),
    go: (path) => onGo(path),
  };
}
