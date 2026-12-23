import type { CareerLevel, Lesson, Stage } from '../content/types';
import type { Snapshot } from '../db/repo';
import { readinessWeights } from './config';

/** How well a stage's topics are known: labs done and quiz scores. Reading alone counts for nothing here. */
export function stageMastery(st: Stage, lessons: Lesson[], s: Snapshot) {
  let sum = 0, n = 0;
  for (const c of st.courses) for (const t of c.topics) {
    n++;
    const ls = lessons.filter((l) => l.stage === st.id && l.course === c.id && l.topics.includes(t) && (l.lab.steps.length || l.quiz.length));
    if (!ls.length) continue;
    // An edited lesson may have only one of the two; then that one counts for all of it.
    sum += ls.reduce((a, l) => { const p = s.progress.get(l.id), lab = l.lab.steps.length ? 0.4 : 0, quiz = l.quiz.length ? 0.6 : 0; return a + ((p?.lab_at ? lab : 0) + (p?.quiz_at ? quiz * (p.best_score ?? 0) : 0)) / (lab + quiz); }, 0) / ls.length;
  }
  return n ? sum / n : 0;
}
export interface Readiness { total: number; skills: { ar: string; en: string; pct: number }[]; skillsPct: number; projectsDone: number; projectsPct: number; examsDone: number; examsOf: number; examsPct: number }
export function readiness(lv: CareerLevel, stages: Stage[], lessons: Lesson[], s: Snapshot): Readiness {
  const mastery = new Map(stages.map((st) => [st.id, stageMastery(st, lessons, s)]));
  const skills = lv.skills.map((k) => ({ ar: k.ar, en: k.en, w: k.w, pct: k.stages.reduce((a, id) => a + (mastery.get(id) ?? 0), 0) / k.stages.length }));
  const skillsPct = skills.reduce((a, k) => a + k.pct * k.w, 0) / skills.reduce((a, k) => a + k.w, 0);
  const done = lv.projects.map((id) => s.projects.get(id)).filter((p) => p?.done_at);
  // A finished project counts by the learner's own score against its checklist.
  const projectsPct = done.reduce((a, p) => a + (p!.score ?? 0) / 100, 0) / Math.max(1, lv.projects.length);
  const need = [...new Set(lv.skills.flatMap((k) => k.stages))];
  const best = need.map((id) => Math.max(0, ...s.attempts.filter((a) => a.kind === 'stage' && a.ref_id === id && a.passed).map((a) => a.correct / a.total)));
  const examsPct = best.reduce((a, x) => a + x, 0) / need.length;
  const w = readinessWeights;
  return { total: skillsPct * w.skills + projectsPct * w.projects + examsPct * w.exams, skills, skillsPct, projectsDone: done.length, projectsPct, examsDone: best.filter((x) => x > 0).length, examsOf: need.length, examsPct };
}
