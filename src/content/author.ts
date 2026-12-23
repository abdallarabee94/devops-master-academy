import type { Course, Diagram, Lesson, Project, Question, QuestionKind, Stage, Video } from './types';
import { youtubeId } from '../ui/text';

/** Turns whatever was typed, pasted or generated into content the screens can show, and says what is missing. */
export interface Problem { stop: boolean; ar: string; en: string }
export interface Checked<T> { item: T; problems: Problem[] }
type Raw = Record<string, unknown>;

export const newId = (now = Date.now(), salt = Math.random()) => `my-${now.toString(36)}${Math.floor(salt * 1296).toString(36).padStart(2, '0')}`;
export const okId = (x: unknown): x is string => typeof x === 'string' && /^[a-z0-9][a-z0-9-]{1,39}$/.test(x);

const obj = (x: unknown): Raw => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Raw) : {});
const str = (x: unknown, max = 20_000) => (typeof x === 'string' ? x : typeof x === 'number' || typeof x === 'boolean' ? String(x) : '').replace(/\r\n?/g, '\n').trim().slice(0, max);
const strs = (x: unknown, max = 60) => (Array.isArray(x) ? x : typeof x === 'string' ? x.split('\n') : []).map((y) => str(y, 2000)).filter(Boolean).slice(0, max);
const list = <T,>(x: unknown, f: (r: Raw) => T | null, max = 100) => (Array.isArray(x) ? x : []).map((y) => f(obj(y))).filter((y): y is Awaited<T> & {} => y !== null).slice(0, max);
const int = (x: unknown, d: number, min: number, max: number) => { const n = Math.round(Number(x)); return Number.isFinite(n) && x !== '' && x !== null && x !== undefined ? Math.min(max, Math.max(min, n)) : d; };
const pick = <T extends string>(x: unknown, all: readonly T[], d: T): T => (all.includes(x as T) ? (x as T) : d);
const opt = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
export const webUrl = (x: unknown) => { try { const u = new URL(str(x, 2000)); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; } catch { return ''; } };

const kinds = ['mcq', 'code', 'bug', 'scenario', 'tf', 'fill', 'command', 'order'] as const satisfies readonly QuestionKind[];
const levels = ['beginner', 'intermediate', 'advanced'] as const;

export function cleanDiagram(x: unknown): Diagram | undefined {
  const d = obj(x), title = str(d.title, 200) || undefined;
  if (d.type === 'tree') { const text = str(d.text, 5000); return text ? opt({ type: 'tree' as const, title, text }) : undefined; }
  if (d.type === 'table') {
    const head = strs(d.head, 6);
    const rows = (Array.isArray(d.rows) ? d.rows : []).slice(0, 40).map((r) => head.map((_, i) => str((Array.isArray(r) ? r : [])[i], 500))).filter((r) => r.some(Boolean));
    return head.length > 1 && rows.length ? opt({ type: 'table' as const, title, head, rows }) : undefined;
  }
  if (d.type === 'flow' || d.type === 'layers') { const items = list(d.items, (i) => (str(i.t) ? opt({ t: str(i.t, 300), s: str(i.s, 500) || undefined }) : null), 14); return items.length > 1 ? opt({ type: d.type as 'flow' | 'layers', title, items }) : undefined; }
  return undefined;
}
/** A question with everything it needs, or null. In choice questions the first option is the right one. */
export function cleanQuestion(r: Raw, id: string, sections: number): Question | null {
  const kind = pick(r.kind, kinds, 'mcq'), q = str(r.q, 3000), explain = str(r.explain, 3000), code = str(r.code, 5000) || undefined;
  if (!q) return null;
  const ref = r.ref === undefined || r.ref === null || r.ref === '' ? undefined : int(r.ref, -1, -1, 999);
  const b = { id, q, code, explain, level: int(r.level, 1, 1, 3) as 1 | 2 | 3, ref: ref !== undefined && ref >= 0 && ref < sections ? ref : undefined };
  if (kind === 'tf') return typeof r.answer === 'boolean' || ['true', 'false'].includes(String(r.answer)) ? opt({ ...b, kind, answer: String(r.answer) === 'true' }) : null;
  if (kind === 'fill' || kind === 'command') { const accept = strs(r.accept, 20); return accept.length ? opt({ ...b, kind, accept }) : null; }
  if (kind === 'order') { const items = [...new Set(strs(r.items, 8))]; return items.length > 2 ? opt({ ...b, kind, items }) : null; }
  const options = [...new Set(strs(r.options, 6))];
  return options.length > 1 ? opt({ ...b, kind, options }) : null;
}
const cleanVideo = (r: Raw): Video | null => {
  const id = /^[\w-]{11}$/.test(str(r.id)) ? str(r.id) : youtubeId(str(r.url) || str(r.id)), title = str(r.title, 300);
  return id && title ? opt({ id, title, channel: str(r.channel, 200), lang: pick(r.lang, ['ar', 'en'] as const, 'ar'), level: int(r.level, 1, 1, 3) as 1 | 2 | 3, about: str(r.about, 500), duration: /^\d+(:\d\d){1,2}$/.test(str(r.duration)) ? str(r.duration) : undefined, start: int(r.start, 0, 0, 86_400) || undefined }) : null;
};

export const blankLesson = (stage: string, course = 'main'): Raw => ({ stage, course, title: '', en: '', level: 'beginner', minutes: 20, topics: [], objectives: [], simple: '', why: '', where: '', example: '', sections: [{ h: '', md: '' }], commands: [], videos: [], lab: { title: '', goal: '', tools: [], minutes: 20, steps: [], verify: '', troubleshooting: [], extra: '', cleanup: '', cost: '' }, mistakes: [], summary: [], terms: [], quiz: [], exercise: { q: '', hint: '', answer: '' }, sources: [] });
export const blankProject = (): Raw => ({ title: '', en: '', tier: 'beginner', stages: [], hours: 4, repo: '', desc: '', goal: '', needs: [], tools: [], steps: [{ do: '' }], expect: [], rubric: [], mistakes: [] });
export const blankStage = (): Raw => ({ ar: '', en: '', desc: '', tier: 'pro', hours: 10, courses: [] });

/** `was` is the lesson before the edit: question numbers and their links to sections are kept from it. */
export function checkLesson(x: unknown, id: string, stages: Stage[], was?: Lesson): Checked<Lesson> {
  const r = obj(x), problems: Problem[] = [];
  const stop = (ar: string, en: string) => problems.push({ stop: true, ar, en }), warn = (ar: string, en: string) => problems.push({ stop: false, ar, en });
  const title = str(r.title, 200), sections = list(r.sections, (s) => { const h = str(s.h, 300), md = str(s.md); return h || md ? opt({ h: h || title, md, diagram: cleanDiagram(s.diagram) }) : null; });
  const find = (v: string) => stages.find((s) => s.id === v || s.ar === v || s.en.toLowerCase() === v.toLowerCase());
  const st = find(str(r.stage)), course = st?.courses.find((c) => c.id === str(r.course) || c.ar === str(r.course) || c.en === str(r.course)) ?? st?.courses[0];
  const topics = strs(r.topics, 12), l = obj(r.lab), e = obj(r.exercise);
  const rawQuiz = (Array.isArray(r.quiz) ? r.quiz : []).slice(0, 80).map(obj);
  // A question keeps its number, so old answers still belong to it. New ones get a number never used in this lesson.
  let top = Math.max(0, ...[...(was?.quiz ?? []), ...rawQuiz].map((q) => Number(/-q(\d+)$/.exec(String(q.id ?? ''))?.[1] ?? 0)));
  const used = new Set<string>();
  const quiz = rawQuiz.map((q) => {
    let qid = typeof q.id === 'string' && q.id.startsWith(`${id}-q`) && !used.has(q.id) ? q.id : '';
    if (!qid) qid = `${id}-q${++top}`;
    used.add(qid);
    const old = was?.quiz.find((k) => k.id === qid), h = old?.ref !== undefined && old.ref === q.ref ? was!.sections[old.ref]?.h : undefined;
    const ref = h === undefined ? q.ref : sections.findIndex((s) => s.h === h);
    return cleanQuestion({ ...q, ref }, qid, sections.length);
  }).filter((q): q is Question => !!q);
  const steps = list(l.steps, (s) => { const d = str(s.do), cmd = str(s.cmd) || undefined; return d || cmd ? opt({ do: d || 'نفذ الأمر.', where: str(s.where, 80) || undefined, cmd, explain: str(s.explain) || undefined, expect: str(s.expect) || undefined }) : null; });
  const videos = list(r.videos, cleanVideo, 12);
  const item: Lesson = {
    id, stage: st?.id ?? '', course: course?.id ?? 'main', n: was?.n ?? 0,
    title, en: str(r.en, 200) || title, level: pick(r.level, levels, 'beginner'), minutes: int(r.minutes, 20, 1, 600),
    topics: topics.length ? topics : title ? [title] : [], prereqs: strs(r.prereqs, 6).filter(okId), objectives: strs(r.objectives),
    simple: str(r.simple), why: str(r.why), where: str(r.where), example: str(r.example), sections,
    commands: list(r.commands, (c) => (str(c.c) ? opt({ c: str(c.c, 500), d: str(c.d, 2000), ex: str(c.ex, 3000) || undefined }) : null)),
    lab: opt({ title: str(l.title, 300) || (steps.length ? `Lab: ${title}` : ''), goal: str(l.goal), tools: strs(l.tools, 12), needs: strs(l.needs, 12).length ? strs(l.needs, 12) : undefined, minutes: steps.length ? int(l.minutes, 20, 1, 600) : 0, steps, verify: str(l.verify), troubleshooting: list(l.troubleshooting, (t) => (str(t.p) && str(t.s) ? { p: str(t.p), s: str(t.s) } : null)), extra: str(l.extra), cleanup: str(l.cleanup) || undefined, cost: str(l.cost) || undefined }),
    mistakes: list(r.mistakes, (m) => (str(m.m) ? { m: str(m.m), fix: str(m.fix) } : null)), summary: strs(r.summary),
    terms: list(r.terms, (t) => (str(t.t) && str(t.ar) ? { t: str(t.t, 200), ar: str(t.ar, 2000) } : null)), quiz,
    exercise: opt({ q: str(e.q), hint: str(e.hint) || undefined, answer: str(e.answer) }),
    sources: list(r.sources, (s) => (webUrl(s.url) ? { t: str(s.t, 300) || webUrl(s.url), url: webUrl(s.url) } : null), 20), videos,
  };
  if (!title) stop('اكتب عنوان الدرس.', 'Give the lesson a title.');
  if (!st) stop('اختار المرحلة اللي الدرس فيها.', 'Choose the stage of the lesson.');
  if (!item.simple && !sections.some((s) => s.md || s.diagram) && !videos.length) stop('الدرس فاضي. اكتب شرح أو ضيف فيديو.', 'The lesson is empty. Write something or add a video.');
  const lost = (raw: unknown, kept: number) => Math.max(0, (Array.isArray(raw) ? raw : []).filter((y) => Object.values(obj(y)).some((v) => (Array.isArray(v) ? v.some((z) => str(z)) : typeof v === 'string' && str(v) && !(kinds as readonly string[]).includes(v)))).length - kept);
  const badQ = lost(r.quiz, quiz.length), badV = lost((Array.isArray(r.videos) ? r.videos : []).map((v) => ({ id: obj(v).id, url: obj(v).url, title: obj(v).title })), videos.length);
  if (badQ) warn(`${badQ} من الأسئلة ناقص ومش هيظهر. كل سؤال محتاج نص وإجابة، والاختيارات محتاجة اتنين على الأقل.`, `${badQ} unfinished questions will not show.`);
  if (badV) warn(`${badV} من الفيديوهات ناقص ومش هيظهر. محتاج رابط YouTube صح واسم.`, `${badV} videos need a real YouTube link and a name.`);
  const badS = lost(r.sources, item.sources.length); if (badS) warn(`${badS} من المصادر رابطه مش مظبوط ومش هيظهر.`, `${badS} sources have a wrong link.`);
  if (quiz.some((q) => !q.explain)) warn('فيه أسئلة من غير شرح للإجابة. اكتبه عشان تفهم لو غلطت.', 'Some questions have no explanation.');
  if (steps.some((s) => s.cmd && !s.explain)) warn('فيه أوامر في الـ Lab من غير شرح.', 'Some lab commands have no explanation.');
  if (steps.length && !item.lab.verify) warn('الـ Lab من غير "تتأكد إزاي".', 'The lab does not say how to check the result.');
  if (!quiz.length) warn('من غير أسئلة، فالدرس هيكمل من غير اختبار.', 'No questions, so the lesson has no quiz.');
  if (!steps.length) warn('من غير خطوات Lab، فالدرس هيكمل من غير Lab.', 'No lab steps, so the lesson has no lab.');
  if (/\b(aws|az|gcloud|eksctl)\b[^\n]*\b(create|run-instances)|terraform apply/i.test(steps.map((s) => s.cmd ?? '').join('\n')) && !item.lab.cost) warn('فيه أوامر ممكن تعمل موارد مدفوعة على Cloud. اكتب التكلفة وإزاي تمسحها.', 'Some commands may create paid cloud resources. Write the cost and how to delete them.');
  return { item, problems };
}
export function checkProject(x: unknown, id: string, stages: Stage[]): Checked<Project> {
  const r = obj(x), problems: Problem[] = [], title = str(r.title, 200);
  const steps = list(r.steps, (s) => (str(s.do) ? opt({ do: str(s.do), cmd: str(s.cmd) || undefined }) : null), 40);
  const rubric = strs(r.rubric, 20);
  const item: Project = opt({
    id, tier: pick(r.tier, levels, 'beginner'), title, en: str(r.en, 200) || title, stages: strs(r.stages, 14).filter((s) => stages.some((y) => y.id === s)), hours: int(r.hours, 4, 1, 500), paid: r.paid === true || r.paid === 'true' || undefined,
    repo: str(r.repo, 80).replace(/[^\w.-]+/g, '-') || 'my-project', desc: str(r.desc), goal: str(r.goal), needs: strs(r.needs), tools: strs(r.tools, 20), steps, expect: strs(r.expect), rubric: rubric.length ? rubric : ['المشروع شغال', 'فيه README يشرح التشغيل'], mistakes: list(r.mistakes, (m) => (str(m.m) ? { m: str(m.m), fix: str(m.fix) } : null)),
  });
  if (!title) problems.push({ stop: true, ar: 'اكتب اسم المشروع.', en: 'Give the project a name.' });
  if (!steps.length) problems.push({ stop: true, ar: 'ضيف خطوة واحدة على الأقل.', en: 'Add at least one step.' });
  if (!rubric.length) problems.push({ stop: false, ar: 'من غير بنود تقييم، فحطيت بندين عامين.', en: 'No assessment points, so two general ones are used.' });
  return { item, problems };
}
export function checkStage(x: unknown, id: string, was?: Stage): Checked<Stage> {
  const r = obj(x), problems: Problem[] = [], ar = str(r.ar, 120);
  const old = new Map((was?.courses ?? []).map((c) => [c.id, c])), taken = new Set<string>();
  let k = 0;
  const free = () => { let v = ''; do v = `c${++k}`; while (taken.has(v) || old.has(v)); return v; };
  const courses: Course[] = list(r.courses, (c) => {
    const name = str(c.ar, 120), cid = okId(c.id) && !taken.has(c.id) ? c.id : name ? free() : '';
    if (!cid || (!name && !old.has(cid))) return null;
    taken.add(cid);
    return { id: cid, ar: name || old.get(cid)!.ar, en: str(c.en, 120) || name || old.get(cid)!.en, topics: [] };
  }, 20);
  // A course that came with the app holds lessons, so it can be renamed but not dropped.
  for (const c of old.values()) if (!taken.has(c.id)) courses.push(c);
  const item: Stage = opt({ ...(was ?? {}), id, n: was?.n ?? 0, ar, en: str(r.en, 120) || ar, tier: pick(r.tier, ['junior', 'mid', 'pro'] as const, was?.tier ?? 'pro'), hours: int(r.hours, was?.hours ?? 10, 1, 2000), requires: was?.requires ?? [], desc: str(r.desc, 1000), courses: courses.length ? courses : [{ id: 'main', ar: 'الدروس', en: 'Lessons', topics: [] }] });
  if (!ar) problems.push({ stop: true, ar: 'اكتب اسم المرحلة.', en: 'Give the stage a name.' });
  return { item, problems };
}

// ---- moving content between devices, and from an AI chat
export interface Piece { kind: 'lesson' | 'stage' | 'project'; id?: string; data: Raw; hidden?: boolean }
export const packName = 'devops-academy-content';
export const pack = (items: Piece[]) => JSON.stringify({ app: packName, version: 1, items }, null, 1);
/** Reads our own file, or JSON from anywhere else, with or without text around it. Throws 'not-json' or 'nothing'. */
export function unpack(text: string): Piece[] {
  const tries = [text, /```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1], text.slice(text.search(/[[{]/), Math.max(text.lastIndexOf('}'), text.lastIndexOf(']')) + 1)];
  let v: unknown;
  for (const s of tries) { if (!s?.trim()) continue; try { v = JSON.parse(s.trim().replace(/^\uFEFF/, '')); break; } catch { /* try the next reading */ } }
  if (v === undefined || v === null || typeof v !== 'object') throw new Error('not-json');
  const o = obj(v), items = Array.isArray(v) ? v : Array.isArray(o.items) ? o.items : Array.isArray(o.lessons) ? o.lessons : [v];
  const out: Piece[] = items.slice(0, 300).map(obj).flatMap((y): Piece[] => {
    const wrapped = ['lesson', 'stage', 'project'].includes(str(y.kind)) && (y.hidden === true || Object.keys(obj(y.data)).length > 0), data = wrapped ? obj(y.data) : y;
    const kind = wrapped ? (str(y.kind) as Piece['kind']) : data.courses && data.ar ? 'stage' : data.rubric || (data.steps && !data.sections) ? 'project' : data.title && (data.sections || data.simple || data.videos || data.quiz) ? 'lesson' : null;
    if (!kind) return [];
    const id = wrapped ? y.id : data.id;
    if (y.hidden === true) return okId(id) ? [{ kind, id, data: {}, hidden: true }] : [];
    return [{ kind, ...(okId(id) ? { id } : {}), data }];
  });
  if (!out.length) throw new Error('nothing');
  // Stages first, so their lessons find them.
  const rank = { stage: 0, lesson: 1, project: 2 };
  return out.sort((a, b) => rank[a.kind] - rank[b.kind]);
}
/** A request to paste into any AI chat. The answer comes back through `unpack`, and is reviewed like anything else. */
export const aiRequest = (o: { topic: string; stage: Stage; level: (typeof levels)[number]; questions: number }) => `اكتب درس كامل بالعامية المصرية البسيطة عن: ${o.topic}

الدرس في مرحلة "${o.stage.ar}" (${o.stage.en}) من مسار تعلم DevOps، والمستوى ${o.level}.

القواعد:
- رد بـ JSON واحد بس، من غير أي كلام قبله أو بعده، وبنفس أسماء الحقول اللي تحت.
- الشرح: تشبيه بسيط من الحياة، وبعده ليه بنحتاجه، وبيتستخدم فين، ومثال من الشغل، وبعدها 3 لـ 5 أجزاء.
- ‏md نص عادي وفيه **مهم** و \`أمر\` وقوايم بـ "- ".
- الـ Lab بيتنفذ على Ubuntu ومجاني، وكل أمر معاه شرح ونتيجة متوقعة. لو فيه خدمة مدفوعة اكتبها في cost وإزاي تتمسح.
- ${o.questions} أسئلة متنوعة. في الاختيارات، أول اختيار هو الصح دايمًا.
- سيب videos فاضية. متألفش روابط ولا عناوين فيديوهات.
- المصادر من المواقع الرسمية بس، ولو مش متأكد من رابط متكتبوش.

${JSON.stringify({
    stage: o.stage.id, title: 'عنوان الدرس', en: 'English title', level: o.level, minutes: 25, topics: [o.topic], objectives: ['هتعرف كذا'],
    simple: '', why: '', where: '', example: '', sections: [{ h: 'عنوان الجزء', md: 'الشرح', diagram: { type: 'flow', title: '', items: [{ t: 'خطوة', s: 'شرحها' }, { t: 'خطوة', s: 'شرحها' }] } }],
    commands: [{ c: 'الأمر', d: 'بيعمل إيه', ex: 'مثال كامل' }],
    lab: { title: '', goal: '', tools: ['Ubuntu'], minutes: 25, steps: [{ do: 'المطلوب', cmd: 'الأمر', explain: 'بيعمل إيه', expect: 'هتشوف إيه' }], verify: 'تتأكد إزاي', troubleshooting: [{ p: 'المشكلة', s: 'الحل' }], extra: 'تحدي إضافي', cleanup: '', cost: '' },
    mistakes: [{ m: 'الغلط', fix: 'الصح' }], summary: [''], terms: [{ t: 'Term', ar: 'معناه' }],
    quiz: [{ kind: 'mcq', level: 1, q: 'السؤال', options: ['الصح', 'غلط', 'غلط'], explain: 'ليه' }, { kind: 'tf', level: 1, q: '', answer: true, explain: '' }, { kind: 'command', level: 2, q: '', accept: ['الأمر الصح'], explain: '' }, { kind: 'order', level: 1, q: '', items: ['أول', 'تاني', 'تالت'], explain: '' }],
    exercise: { q: '', hint: '', answer: '' }, sources: [{ t: '', url: 'https://' }], videos: [],
  }, null, 1)}`;
