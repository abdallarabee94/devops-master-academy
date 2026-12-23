import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { applyContent, lessons, stages } from '../content';
import { onLostTab, openDb } from '../db/open';
import { Repo, type Snapshot } from '../db/repo';
import { defaults } from '../domain/config';
import type { AreaResult } from '../domain/placement';
import type { Rules } from '../domain/progress';
import type { Ctx } from '../domain/path';
import { accents, makeTheme, type AccentId, type Theme } from '../ui/theme';

type Mode = 'system' | 'light' | 'dark';
export interface Prefs { mode: Mode; lang: 'ar' | 'en'; accent: AccentId; scale: number; passMark: number; dailyMinutes: number; videoRequired: boolean; welcomed: boolean;
  /** Weekly days off, 0 is Sunday. */ restDays: number[]; name: string; remind: { on: boolean; time: string; lesson: boolean; review: boolean; weekly: boolean; open?: boolean } }
interface Store {
  snap: Snapshot; repo: Repo; prefs: Prefs; theme: Theme; rules: Rules; ctx: Ctx;
  placement: Record<string, AreaResult>;
  /** Runs a change, then reloads what the screens show. Throws nothing: a failure shows a message. */
  act: (fn: (r: Repo) => Promise<unknown>) => Promise<boolean>;
  setPref: <K extends keyof Prefs>(k: K, v: Prefs[K]) => Promise<boolean>;
  message: string | null; say: (m: string) => void;
  t: (ar: string, en: string) => string; rtl: boolean;
}
const C = createContext<Store | null>(null);
export const useStore = () => useContext(C)!;

/** For looking at something that isn't published: everything draws as usual, and a tick or a button saves nothing. */
export function PreviewStore({ children }: { children: ReactNode }) {
  const s = useStore();
  const value = useMemo<Store>(() => ({ ...s, act: async () => true, snap: { ...s.snap, progress: new Map(), labSteps: new Map(), userVideos: [] } }), [s]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

const num = (v: string | undefined, d: number, min: number, max: number) => { const n = Number(v); return v !== undefined && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d; };
const remindOff: Prefs['remind'] = { on: false, time: '20:00', lesson: true, review: true, weekly: true, open: true };
function json<T>(v: string | undefined, d: T, ok: (x: unknown) => boolean): T { try { const x = JSON.parse(v ?? '') as T; return ok(x) ? x : d; } catch { return d; } }
function readPrefs(s: Record<string, string>): Prefs {
  return {
    mode: (['light', 'dark'].includes(s.mode) ? s.mode : 'system') as Mode,
    lang: s.lang === 'en' ? 'en' : 'ar',
    accent: (s.accent in accents ? s.accent : 'teal') as AccentId,
    scale: num(s.scale, 1, 0.85, 1.4),
    passMark: num(s.passMark, defaults.passMark, 50, 100),
    dailyMinutes: num(s.dailyMinutes, defaults.dailyMinutes, 10, 600),
    videoRequired: s.videoRequired === 'true',
    welcomed: s.welcomed === 'true',
    restDays: json<number[]>(s.restDays, [], (v) => Array.isArray(v) && v.every((x) => Number.isInteger(x) && x >= 0 && x <= 6) && v.length < 7),
    name: (s.name ?? '').slice(0, 60),
    remind: json(s.remind, remindOff, (v) => typeof v === 'object' && v !== null && /^([01]\d|2[0-3]):[0-5]\d$/.test(String((v as { time?: string }).time))),
  };
}

export function StoreProvider({ children, fallback }: { children: ReactNode; fallback: (error?: string) => ReactNode }) {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string | null>(null);
  const repo = useRef<Repo | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const system = useColorScheme();
  // The learner's own content goes in before the screens see the new data.
  const content = useRef('');
  const load = useCallback(async () => {
    const s = await repo.current!.load(), key = s.userContent.filter((r) => !r.id.startsWith('draft:')).map((r) => `${r.id}@${r.updated_at}`).join();
    if (key !== content.current) { applyContent(s.userContent); content.current = key; }
    setSnap(s);
  }, []);

  useEffect(() => {
    onLostTab(() => { setSnap(null); setError('other-tab'); });
    (async () => {
      repo.current = new Repo(await openDb());
      await load();
    })().catch((e) => setError(String(e?.message ?? e)));
  }, [load]);

  const say = useCallback((m: string) => {
    setMessage(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 3500);
  }, []);
  const act = useCallback<Store['act']>(async (fn) => {
    try {
      await fn(repo.current!);
      await load();
      return true;
    } catch (e) {
      say('ما قدرتش أحفظ: ' + String((e as Error)?.message ?? e));
      return false;
    }
  }, [say, load]);

  // Settings change rarely and progress often, so what comes from settings keeps its identity.
  const settings = snap ? JSON.stringify(snap.settings) : '';
  const fixed = useMemo(() => {
    const s = JSON.parse(settings || '{}') as Record<string, string>;
    const prefs = readPrefs(s);
    let placement: Record<string, AreaResult> = {};
    try { placement = JSON.parse(s.placement ?? '{}'); } catch { /* a broken value means no placement yet */ }
    return { prefs, placement, rules: { videoRequired: prefs.videoRequired }, t: (ar: string, en: string) => (prefs.lang === 'ar' ? ar : en) };
  }, [settings]);
  const ctx = useMemo(() => (snap ? { stages, lessons, map: snap.progress, rules: fixed.rules, placement: fixed.placement } : null), [snap, fixed]);
  const setPref = useCallback<Store['setPref']>((k, v) => act((r) => r.setSetting(k, typeof v === 'object' ? JSON.stringify(v) : String(v))), [act]);
  const value = useMemo<Store | null>(() => {
    if (!snap || !ctx || !repo.current) return null;
    const { prefs, placement, rules, t } = fixed;
    const dark = prefs.mode === 'dark' || (prefs.mode === 'system' && system === 'dark');
    return {
      snap, repo: repo.current, prefs, rules, placement, act, message, say,
      ctx,
      theme: makeTheme(dark, prefs.accent, prefs.scale),
      setPref, t, rtl: prefs.lang === 'ar',
    };
  }, [snap, ctx, fixed, message, system, act, say, setPref]);

  return value ? <C.Provider value={value}>{children}</C.Provider> : <>{fallback(error)}</>;
}
