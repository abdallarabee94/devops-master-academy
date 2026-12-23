import { useEffect, useMemo, useRef, useState } from 'react';
import { base, isHidden, lessonById, projectById, rowId, stageById, stages } from '../content';
import { blankLesson, blankProject, blankStage, checkLesson, checkProject, checkStage, newId, pack, type Checked, type Piece } from '../content/author';
import type { Lesson, Project, Stage } from '../content/types';
import type { UserContent } from '../db/repo';
import type { Rec } from '../ui/form';
import { useStore } from './store';

export type Kind = UserContent['kind'];
export const live = (kind: Kind, id: string): Lesson | Project | Stage | undefined => (kind === 'lesson' ? lessonById : kind === 'project' ? projectById : stageById).get(id);
export const built = (kind: Kind, id: string) => (kind === 'lesson' ? base.lessons : kind === 'project' ? base.projects : base.stages).some((x) => x.id === id);
export function check(kind: Kind, id: string, data: unknown): Checked<Lesson | Project | Stage> {
  // The version on screen, or the one that came with the app when it is hidden.
  if (kind === 'lesson') return checkLesson(data, id, stages, lessonById.get(id) ?? base.lessons.find((l) => l.id === id));
  if (kind === 'project') return checkProject(data, id, stages);
  return checkStage(data, id, stageById.get(id));
}
export const kindName = (k: Kind, t: (a: string, e: string) => string) => ({ lesson: t('درس', 'Lesson'), stage: t('مرحلة', 'Stage'), project: t('مشروع', 'Project') })[k];
export const titleOf = (kind: Kind, d: unknown) => { const x = (d ?? {}) as Rec; return String((kind === 'stage' ? x.ar : x.title) || ''); };

/** Everything the learner has written, changed or hidden. */
export function useOwn() {
  const { snap } = useStore();
  return useMemo(() => {
    const drafts: { kind: Kind; id: string; data: Rec }[] = [], done: { kind: Kind; id: string; data: Rec; hidden: boolean; built: boolean }[] = [];
    for (const r of snap.userContent) {
      let data: Rec = {};
      try { data = JSON.parse(r.json) as Rec; } catch { /* shown without a name, so it can be deleted */ }
      if (r.id.startsWith('draft:')) drafts.push({ kind: r.kind, id: r.id.slice(`draft:${r.kind}:`.length), data });
      else { const id = r.id.slice(r.kind.length + 1); done.push({ kind: r.kind, id, data, hidden: isHidden(r), built: built(r.kind, id) }); }
    }
    return { drafts, done };
  }, [snap.userContent]);
}
/** One piece being written. It is kept as a draft while typing, and nothing on the screens changes until it is published. */
export function useDraft(kind: Kind, param: string, start?: Rec) {
  const { snap, act } = useStore();
  const [id] = useState(() => (param === 'new' ? newId() : param));
  const row = snap.userContent.find((r) => r.id === rowId(kind, id, true));
  const [data, setData] = useState<Rec | null>(() => {
    if (row) try { return JSON.parse(row.json) as Rec; } catch { /* start from what is live */ }
    const now = live(kind, id) ?? (kind === 'lesson' ? base.lessons : kind === 'project' ? base.projects : base.stages).find((x) => x.id === id);
    if (now) return JSON.parse(JSON.stringify(now)) as Rec;
    return param === 'new' ? { ...(kind === 'lesson' ? blankLesson(stages[0].id) : kind === 'project' ? blankProject() : blankStage()), ...start } : null;
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null), latest = useRef<Rec | null>(null);
  const flush = async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const d = latest.current; latest.current = null;
    return d ? act((r) => r.saveContent(rowId(kind, id, true), kind, JSON.stringify(d))) : true;
  };
  const save = useRef(flush);
  useEffect(() => { save.current = flush; });
  // Leaving the page in the middle of a word keeps the word.
  useEffect(() => () => { void save.current(); }, []);
  const change = (d: Rec) => { setData(d); latest.current = d; if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => void save.current(), 900); };
  const drop = async () => { if (timer.current) clearTimeout(timer.current); latest.current = null; return act((r) => r.deleteContent(rowId(kind, id, true))); };
  return { id, data, change, flush, drop, saved: !!row };
}
/** Everything in one file, to move to another device or to share. Drafts are left out. */
export const packAll = (done: ReturnType<typeof useOwn>['done']) => pack(done.map((x): Piece => (x.hidden ? { kind: x.kind, id: x.id, data: {}, hidden: true } : { kind: x.kind, id: x.id, data: x.data })));
/** A piece from a file or an AI chat, ready for the editor: the stage by its number or its name, and links where the editor looks for them. */
export function prepare(p: Piece): { kind: Kind; id: string; json: string } {
  const d: Rec = { ...p.data };
  if (p.kind === 'lesson') {
    const v = String(d.stage ?? '').trim(), st = stages.find((s) => s.id === v || s.ar === v || s.en.toLowerCase() === v.toLowerCase());
    if (st) { d.stage = st.id; if (!st.courses.some((c) => c.id === d.course)) d.course = st.courses[0].id; }
    if (Array.isArray(d.videos)) d.videos = (d.videos as Rec[]).map((x) => (x && !x.id && x.url ? { ...x, id: x.url } : x));
  }
  return { kind: p.kind, id: p.id ?? newId(), json: JSON.stringify(d) };
}
