import stagesJson from './generated/stages.json';
import lessonsJson from './generated/lessons.json';
import placementJson from './generated/placement.json';
import projectsJson from './generated/projects.json';
import careerJson from './generated/career.json';
import interviewJson from './generated/interview.json';
import type { CareerLevel, InterviewArea, Lesson, PlacementArea, Project, Question, Stage } from './types';

/** What came with the app. It never changes; the learner's own edits sit on top of it. */
export const base = {
  stages: stagesJson as unknown as Stage[],
  lessons: lessonsJson as unknown as Lesson[],
  projects: projectsJson as unknown as Project[],
};
export const placement = placementJson as unknown as PlacementArea[];
export const career = careerJson as unknown as CareerLevel[];
export const interview = interviewJson as unknown as InterviewArea[];
export const interviewById = new Map(interview.flatMap((a) => a.items.map((q) => [q.id, { q, area: a }] as const)));

// These keep their identity, so every screen can import them. `applyContent` fills them again after a change.
export const stages: Stage[] = [];
export const lessons: Lesson[] = [];
export const projects: Project[] = [];
export const stageById = new Map<string, Stage>();
export const lessonById = new Map<string, Lesson>();
export const projectById = new Map<string, Project>();
export const questionById = new Map<string, { q: Question; lesson: Lesson }>();
/** The path without the learner's own additions: levels, certificates and readiness are measured on it. */
export const path: { stages: Stage[]; lessons: Lesson[] } = { stages: [], lessons: [] };

export interface ContentRow { id: string; kind: 'lesson' | 'stage' | 'project'; json: string }
/** Saved rows are named `lesson:it-01`; a piece still being written is `draft:lesson:it-01`. */
export const rowId = (kind: ContentRow['kind'], id: string, draft = false) => `${draft ? 'draft:' : ''}${kind}:${id}`;
export const isHidden = (row?: ContentRow) => !!row && row.json === '{"hidden":true}';

let version = 0;
/** Goes up on every change of content, for what is worked out once and kept. */
export const contentVersion = () => version;
const fill = <T extends { id: string }>(list: T[], map: Map<string, T>, items: T[]) => {
  list.length = 0; list.push(...items);
  map.clear(); for (const x of items) map.set(x.id, x);
};
const topicKey = (l: Lesson) => (t: string) => `${l.stage}/${l.course}/${t}`;

/** Puts the learner's edits, additions and hidden pieces over what came with the app. */
export function applyContent(rows: ContentRow[] = []) {
  const read = <T extends { id: string }>(kind: ContentRow['kind'], from: T[]) => {
    const mine = new Map<string, T | null>();
    for (const r of rows) {
      if (r.kind !== kind || !r.id.startsWith(`${kind}:`)) continue;
      const id = r.id.slice(kind.length + 1);
      if (isHidden(r)) { mine.set(id, null); continue; }
      try { mine.set(id, { ...(JSON.parse(r.json) as T), id }); } catch { /* a broken row shows the original */ }
    }
    const known = new Set(from.map((x) => x.id));
    return [
      ...from.filter((x) => mine.get(x.id) !== null).map((x) => (mine.has(x.id) ? { ...x, ...mine.get(x.id)!, edited: true, own: false } : x)),
      ...[...mine].filter(([id, x]) => x && !known.has(id)).map(([, x]) => ({ ...x!, own: true })),
    ] as (T & { own?: boolean; edited?: boolean })[];
  };
  // Stages get their own copy of the topic lists, because lessons may add to them below.
  const first = new Map(base.stages.flatMap((s) => s.courses.map((c) => [`${s.id}/${c.id}`, c.topics] as const)));
  const st = read('stage', base.stages).map((s, i) => ({ ...s, n: i + 1, courses: s.courses.map((c) => ({ ...c, topics: [...(first.get(`${s.id}/${c.id}`) ?? [])] })) }));
  const byStage = new Map(st.map((s) => [s.id, s]));
  let ls = read('lesson', base.lessons).filter((l) => byStage.has(l.stage));
  const ids = new Set(ls.map((l) => l.id)), order = new Map(st.map((s, i) => [s.id, i])), n = new Map<string, number>();
  ls = ls.map((l, i) => ({ l, i })).sort((a, b) => order.get(a.l.stage)! - order.get(b.l.stage)! || a.i - b.i).map(({ l }) => {
    const s = byStage.get(l.stage)!;
    n.set(s.id, (n.get(s.id) ?? 0) + 1);
    return { ...l, n: n.get(s.id)!, course: s.courses.some((c) => c.id === l.course) ? l.course : s.courses[0].id, prereqs: l.prereqs.filter((p) => ids.has(p)) };
  });
  // A topic that only a hidden lesson covered leaves the count with it.
  const covered = new Set(ls.flatMap((l) => l.topics.map(topicKey(l))));
  const gone = new Set(base.lessons.filter((l) => !ids.has(l.id)).flatMap((l) => l.topics.map(topicKey(l))).filter((k) => !covered.has(k)));
  if (gone.size) for (const s of st) for (const c of s.courses) c.topics = c.topics.filter((t) => !gone.has(`${s.id}/${c.id}/${t}`));
  path.stages = st.filter((s) => !s.own).map((s) => ({ ...s, courses: s.courses.map((c) => ({ ...c, topics: [...c.topics] })) }));
  path.lessons = ls.filter((l) => !l.own);
  for (const l of ls) { const c = byStage.get(l.stage)!.courses.find((x) => x.id === l.course)!; for (const t of l.topics) if (!c.topics.includes(t)) c.topics.push(t); }

  fill(stages, stageById, st);
  fill(lessons, lessonById, ls);
  fill(projects, projectById, read('project', base.projects).map((p) => ({ ...p, stages: p.stages.filter((s) => byStage.has(s)) })));
  questionById.clear();
  for (const l of ls) for (const q of l.quiz) questionById.set(q.id, { q, lesson: l });
  version++;
}
applyContent();

export const lessonsOf = (stageId: string) => lessons.filter((l) => l.stage === stageId);
export const lessonsForTopic = (stageId: string, courseId: string, topic: string) =>
  lessons.filter((l) => l.stage === stageId && l.course === courseId && l.topics.includes(topic));
