import { count } from '../ui/count';
import { useMemo } from 'react';
import { lessonById, lessons, path, questionById, stages } from '../content';
import type { Part } from '../db/repo';
import { currentLevel } from '../domain/levels';
import { hoursLeft, lessonDone, overallPct, pace, partDone, requiredParts, stagePct, streak } from '../domain/progress';
import { nextLesson } from '../domain/path';
import { isOff } from './learn';
import { useStore } from './store';

/** Every figure on the dashboard, computed from the saved activity. */
export function useStats() {
  const store = useStore();
  const { snap, rules, ctx, prefs } = store;
  return useMemo(() => {
    const today = new Date();
    const map = snap.progress;
    const pct = new Map(stages.map((s) => [s.id, stagePct(s, lessons, map, rules)]));
    const done = lessons.filter((l) => lessonDone(l, map, rules));
    const tests = snap.attempts.filter((a) => a.kind !== 'placement' && a.kind !== 'interview');
    const lv = currentLevel(path.stages, (id) => stagePct(path.stages.find((s) => s.id === id)!, path.lessons, map, rules));
    const p = pace(snap.days, today, prefs.dailyMinutes);
    const junior = stages.filter((s) => s.tier === 'junior');
    const weak = new Map<string, number>();
    for (const s of snap.qstats.values()) {
      const l = questionById.get(s.question_id)?.lesson;
      if (l && !s.last_ok) weak.set(l.id, (weak.get(l.id) ?? 0) + 1);
    }
    const byStage = stages.map((s) => {
      let right = 0, total = 0;
      for (const [id, x] of snap.qstats) if (questionById.get(id)?.lesson.stage === s.id) { total += x.seen; right += x.seen - x.wrong; }
      return { stage: s, right, total };
    }).filter((x) => x.total >= 6);
    return {
      today, pct, overall: overallPct(stages, lessons, map, rules), done, level: lv.level, levelNext: lv.next, pace: p,
      labs: lessons.filter((l) => partDone(map.get(l.id), 'lab')).length,
      quizzes: lessons.filter((l) => partDone(map.get(l.id), 'quiz')).length,
      videosDone: [...snap.videos.values()].filter((v) => v.done_at).length,
      tests, avgScore: tests.length ? tests.reduce((a, x) => a + x.correct / x.total, 0) / tests.length : null,
      seconds: snap.days.reduce((a, d) => a + d.seconds, 0), streak: streak(snap.days, today, isOff(store)), projects: [...snap.projects.values()].filter((p) => p.done_at).length,
      hoursJunior: hoursLeft(junior, lessons, map, rules), hoursAll: hoursLeft(stages, lessons, map, rules),
      weak: [...weak].map(([id, n]) => ({ lesson: lessonById.get(id)!, n })).sort((a, b) => b.n - a.n),
      strong: byStage.filter((x) => x.right / x.total >= 0.8), next: nextLesson(ctx),
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap, rules, ctx, prefs.dailyMinutes, prefs.restDays]);
}
export function nextPart(l: (typeof lessons)[number], store: ReturnType<typeof useStore>): Part {
  return requiredParts(l, store.rules).find((x) => !partDone(store.snap.progress.get(l.id), x)) ?? 'read';
}
export const partName = (p: Part, t: (a: string, e: string) => string) => ({ read: t('الشرح', 'Lesson'), video: t('الفيديو', 'Video'), lab: 'Lab', quiz: t('الاختبار', 'Quiz') })[p];
export function duration(sec: number, t: (a: string, e: string) => string) {
  const m = Math.floor(sec / 60);
  if (m < 60) return t(`${count(m, 'minute')}`, `${m} min`);
  return t(`${Math.floor(m / 60)} س ${m % 60 ? `و ${m % 60} د` : ''}`.trim(), `${Math.floor(m / 60)}h ${m % 60}m`);
}
export function etaText(hours: number, minutes: number, t: (a: string, e: string) => string) {
  const days = Math.ceil((hours * 60) / minutes);
  if (days <= 0) return t('خلصت', 'Done');
  if (days < 60) return t(`حوالي ${count(days, 'day')}`, `about ${days} days`);
  const mo = Math.round(days / 30.4);
  return mo < 24 ? t(`حوالي ${count(mo, 'month')}`, `about ${mo} months`) : t(`حوالي ${(mo / 12).toFixed(1)} سنة`, `about ${(mo / 12).toFixed(1)} years`);
}
