/** Reads content/*.yaml, checks it, and writes src/content/generated/*.json.  Run: npm run content */
import fs from 'node:fs';
import path from 'node:path';
import { load } from 'js-yaml';
import { z } from 'zod';

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'src/content/generated');
const read = (f: string) => load(fs.readFileSync(f, 'utf8')) as any;
const s = z.string().trim().min(1);
const item = z.strictObject({ t: s, s: s.optional() });
const diagram = z.union([
  z.strictObject({ type: z.enum(['flow', 'layers']), title: s.optional(), items: z.array(item).min(2) }),
  z.strictObject({ type: z.literal('table'), title: s.optional(), head: z.array(s), rows: z.array(z.array(z.string())) })
    .refine((d) => d.rows.every((r) => r.length === d.head.length), 'table row width'),
  z.strictObject({ type: z.literal('tree'), title: s.optional(), text: s }),
]);
const qb = { q: s, code: s.optional(), explain: s, level: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1), ref: z.number().int().optional() };
const question = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.enum(['mcq', 'code', 'bug', 'scenario']), ...qb, options: z.array(s).min(3).max(5) })
    .refine((q) => new Set(q.options).size === q.options.length, 'duplicate options'),
  z.strictObject({ kind: z.literal('tf'), ...qb, answer: z.boolean() }),
  z.strictObject({ kind: z.enum(['fill', 'command']), ...qb, accept: z.array(s).min(1) }),
  z.strictObject({ kind: z.literal('order'), ...qb, items: z.array(s).min(3).max(6) }),
]);
const lessonSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+-\d{2}$/), course: s.default('main'), title: s, en: s,
  level: z.enum(['beginner', 'intermediate', 'advanced']), minutes: z.number().int().min(10),
  topics: z.array(s).min(1), prereqs: z.array(s).default([]), objectives: z.array(s).min(3),
  simple: s, why: s, where: s, example: s,
  sections: z.array(z.strictObject({ h: s, md: s, diagram: diagram.optional() })).min(3),
  commands: z.array(z.strictObject({ c: s, d: s, ex: s.optional() })).default([]),
  lab: z.strictObject({
    title: s, goal: s, tools: z.array(s).min(1), needs: z.array(s).optional(), minutes: z.number().int(),
    steps: z.array(z.strictObject({ do: s, where: s.optional(), cmd: s.optional(), explain: s.optional(), expect: s.optional() })
      .refine((x) => !x.cmd || x.explain, 'a command needs an explanation')).min(3),
    verify: s, troubleshooting: z.array(z.strictObject({ p: s, s })).min(1), extra: s, cleanup: s.optional(), cost: s.optional(),
  }),
  mistakes: z.array(z.strictObject({ m: s, fix: s })).min(2), summary: z.array(s).min(3),
  terms: z.array(z.strictObject({ t: s, ar: s })).min(2), quiz: z.array(question).min(8),
  exercise: z.strictObject({ q: s, hint: s.optional(), answer: s }),
  sources: z.array(z.strictObject({ t: s, url: z.url() })).default([]),
});
const videoSchema = z.strictObject({
  id: z.string().regex(/^[\w-]{11}$/), title: s, channel: s, lang: z.enum(['ar', 'en']),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]), about: s, duration: s.optional(), start: z.number().int().optional(),
});

const errors: string[] = [];
const fail = (m: string) => errors.push(m);
const parse = <T>(schema: z.ZodType<T>, v: unknown, where: string): T | undefined => {
  const r = schema.safeParse(v);
  if (r.success) return r.data;
  for (const i of r.error.issues) fail(`${where}: ${i.path.join('.')} ${i.message}`);
};

const stages = read(path.join(root, 'content/roadmap.yaml')).stages.map((x: any, i: number) => ({ ...x, n: i + 1 }));
const stageIds = new Set(stages.map((x: any) => x.id));
for (const st of stages) for (const r of st.requires) if (!stageIds.has(r)) fail(`roadmap: ${st.id} requires unknown ${r}`);

const videosFile = path.join(root, 'content/videos.yaml');
const videos: Record<string, any[]> = fs.existsSync(videosFile) ? read(videosFile) ?? {} : {};

const lessons: any[] = [];
for (const st of stages) {
  const dir = path.join(root, 'content/lessons', st.id);
  if (!fs.existsSync(dir)) continue;
  fs.readdirSync(dir).filter((f) => f.endsWith('.yaml')).sort().forEach((f, i) => {
    let raw: any;
    try { raw = read(path.join(dir, f)); } catch (e) { return fail(`${f}: ${(e as Error).message}`); }
    const l = parse(lessonSchema, raw, f);
    if (!l) return;
    const course = st.courses.find((c: any) => c.id === l.course);
    if (!course) return fail(`${f}: unknown course ${l.course}`);
    for (const t of l.topics) if (!course.topics.includes(t)) fail(`${f}: topic "${t}" is not in the roadmap`);
    const quiz = l.quiz.map((q, k) => ({ id: `${l.id}-q${k + 1}`, ...q }));
    for (const q of quiz) if (q.ref !== undefined && !l.sections[q.ref]) fail(`${f}: ${q.id} ref ${q.ref}`);
    const vids = (videos[l.id] ?? []).map((v, k) => parse(videoSchema, v, `videos ${l.id}[${k}]`)).filter(Boolean);
    lessons.push({ stage: st.id, n: i + 1, ...l, quiz, videos: vids });
  });
}
const ids = new Set(lessons.map((l) => l.id));
if (ids.size !== lessons.length) fail('duplicate lesson id');
for (const l of lessons) for (const p of l.prereqs) if (!ids.has(p)) fail(`${l.id}: unknown prereq ${p}`);
for (const k of Object.keys(videos)) if (!ids.has(k)) fail(`videos: unknown lesson ${k}`);

const pl = read(path.join(root, 'content/placement.yaml')).areas.map((a: any) => {
  if (!stageIds.has(a.stage)) fail(`placement: unknown stage ${a.stage}`);
  return { ...a, questions: a.questions.map((q: any, i: number) => ({ id: `pl-${a.id}-${i + 1}`, ...(parse(question, { kind: 'mcq', ...q }, `placement ${a.id}`) as any) })) };
});

// ---- projects and career levels
const projectSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/), tier: z.enum(['beginner', 'intermediate', 'advanced']), title: s, en: s, stages: z.array(s).min(1), hours: z.number().int().positive(), paid: z.boolean().optional(), repo: s,
  desc: s, goal: s, needs: z.array(s).min(1), tools: z.array(s).min(1), steps: z.array(z.strictObject({ do: s, cmd: s.optional() })).min(5), expect: z.array(s).min(2), rubric: z.array(s).min(3),
  mistakes: z.array(z.strictObject({ m: s, fix: s })).min(1),
});
const projects = (read(path.join(root, 'content/projects.yaml')).projects as any[]).map((x, i) => parse(projectSchema, x, `project ${x?.id ?? i}`)).filter((x) => !!x);
const projectIds = new Set(projects.map((x) => x.id));
if (projectIds.size !== projects.length) fail('duplicate project id');
for (const x of projects) for (const st of x.stages) if (!stageIds.has(st)) fail(`project ${x.id}: unknown stage ${st}`);
const careerSchema = z.strictObject({ id: s, ar: s, en: s, about: s, skills: z.array(z.strictObject({ ar: s, en: s, stages: z.array(s).min(1), w: z.number().positive() })).min(2), projects: z.array(s).min(1) });
const career = (read(path.join(root, 'content/career.yaml')).levels as any[]).map((x, i) => parse(careerSchema, x, `career ${x?.id ?? i}`)).filter((x) => !!x);
for (const x of career) { for (const k of x.skills) for (const st of k.stages) if (!stageIds.has(st)) fail(`career ${x.id}: unknown stage ${st}`); for (const pr of x.projects) if (!projectIds.has(pr)) fail(`career ${x.id}: unknown project ${pr}`); }

// ---- interview questions
const ivSchema = z.strictObject({ l: z.union([z.literal(1), z.literal(2), z.literal(3)]), r: s, q: s, a: s, p: z.array(s).min(2).max(6) });
const interview = (read(path.join(root, 'content/interview.yaml')).areas as any[]).map((a) => ({
  id: a.id, ar: a.ar, en: a.en,
  items: (a.items as any[]).map((x, i) => { const v = parse(ivSchema, x, `interview ${a.id}[${i}]`); if (v && !ids.has(v.r)) fail(`interview ${a.id}[${i}]: unknown lesson ${v.r}`); return { id: `iv-${a.id}-${i + 1}`, area: a.id, ...v }; }),
}));

if (errors.length) { console.error(errors.join('\n')); console.error(`\n${errors.length} content error(s)`); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'stages.json'), JSON.stringify(stages));
fs.writeFileSync(path.join(out, 'lessons.json'), JSON.stringify(lessons));
fs.writeFileSync(path.join(out, 'placement.json'), JSON.stringify(pl));
fs.writeFileSync(path.join(out, 'projects.json'), JSON.stringify(projects));
fs.writeFileSync(path.join(out, 'career.json'), JSON.stringify(career));

fs.writeFileSync(path.join(out, 'interview.json'), JSON.stringify(interview));

const n = (f: (l: any) => number) => lessons.reduce((a, l) => a + f(l), 0);
console.table(stages.map((st: any) => {
  const topics = st.courses.flatMap((c: any) => c.topics.map((t: string) => c.id + '/' + t));
  const covered = new Set(lessons.filter((l) => l.stage === st.id).flatMap((l) => l.topics.map((t: string) => l.course + '/' + t)));
  return { stage: st.id, lessons: lessons.filter((l) => l.stage === st.id).length, topics: topics.length, covered: covered.size, missing: topics.length - covered.size };
}));
console.log({ lessons: lessons.length, labs: n(() => 1), questions: n((l) => l.quiz.length), videos: n((l) => l.videos.length),
  uniqueVideos: new Set(lessons.flatMap((l) => l.videos.map((v: any) => v.id))).size, commands: n((l) => l.commands.length), terms: n((l) => l.terms.length), projects: projects.length, interview: interview.reduce((a, x) => a + x.items.length, 0), placement: pl.reduce((a: number, x: any) => a + x.questions.length, 0) });
