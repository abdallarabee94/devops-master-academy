import { afterEach, describe, expect, it } from 'vitest';
import { applyContent, base, lessonById, lessons, lessonsOf, path, questionById, rowId, stageById, stages, type ContentRow } from '../src/content';
import { aiRequest, blankLesson, checkLesson, checkProject, checkStage, newId, pack, unpack } from '../src/content/author';
import { search } from '../src/content/search';
import { certificates } from '../src/domain/awards';
import { lessonPct, stagePct } from '../src/domain/progress';
import { stageMastery } from '../src/domain/readiness';

const row = (kind: ContentRow['kind'], id: string, x: unknown): ContentRow => ({ id: rowId(kind, id), kind, json: typeof x === 'string' ? x : JSON.stringify(x) });
const mine = (x = {}) => checkLesson({ ...blankLesson('docker'), title: 'Podman', simple: 'بديل Docker', ...x }, 'my-1a', stages).item;
const full = { videoRequired: false };
const p = (id: string, x: object) => new Map([[id, { lesson_id: id, read_at: 1, ...x }]]) as never;
afterEach(() => applyContent());

describe('content on top of the app', () => {
  it('is the same as the app when nothing was added', () => {
    applyContent([]);
    expect(lessons).toEqual(base.lessons); expect(stages).toEqual(base.stages); expect(path.lessons.length).toBe(base.lessons.length);
  });
  it('adds a lesson at the end of its stage, and takes it away again', () => {
    const n = lessonsOf('docker').length, first = lessonsOf('docker').map((l) => l.id);
    applyContent([row('lesson', 'my-1a', mine())]);
    expect(lessonsOf('docker').map((l) => l.id)).toEqual([...first, 'my-1a']);
    expect(lessonById.get('my-1a')).toMatchObject({ n: n + 1, own: true, topics: ['Podman'] });
    expect(stageById.get('docker')!.courses[0].topics).toContain('Podman');
    const at = lessons.map((l) => stages.findIndex((s) => s.id === l.stage)); expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(search('Podman').some((h) => h.lessonId === 'my-1a')).toBe(true);
    applyContent([]);
    expect(stageById.get('docker')!.courses[0].topics).not.toContain('Podman'); expect(search('Podman').some((h) => h.lessonId === 'my-1a')).toBe(false);
    expect(base.stages.find((s) => s.id === 'docker')!.courses[0].topics).not.toContain('Podman');
  });
  it('shows an edit, keeps the order and the question numbers, and gives the original back', () => {
    const was = lessonById.get('dk-01')!, quiz = was.quiz.map((q) => q.id);
    const e = checkLesson({ ...was, title: 'عنوان جديد', quiz: [{ kind: 'tf', q: 'جديد؟', answer: true, explain: 'أيوه', level: 1 }, ...was.quiz.slice(1)] }, 'dk-01', stages, was).item;
    applyContent([row('lesson', 'dk-01', e)]);
    const l = lessonById.get('dk-01')!;
    expect(l).toMatchObject({ title: 'عنوان جديد', n: 1, edited: true, own: false });
    expect(l.quiz.slice(1).map((q) => q.id)).toEqual(quiz.slice(1)); expect(quiz).not.toContain(l.quiz[0].id);
    expect(questionById.has(quiz[0])).toBe(false); expect(questionById.get(l.quiz[0].id)!.lesson.id).toBe('dk-01');
    applyContent([]); expect(lessonById.get('dk-01')!.title).toBe(was.title);
  });
  it('moves question links with their section', () => {
    const was = lessonById.get('dk-01')!, q = was.quiz.find((x) => x.ref === 1)!;
    const e = checkLesson({ ...was, sections: [was.sections[1], was.sections[2] ?? was.sections[0]] }, 'dk-01', stages, was).item;
    expect(e.quiz.find((x) => x.id === q.id)!.ref).toBe(0);
    for (const x of e.quiz) if (x.ref !== undefined) expect(e.sections[x.ref]).toBeTruthy();
  });
  it('hides a lesson with its topics, so the stage can still reach 100%', () => {
    applyContent([row('lesson', 'dk-02', '{"hidden":true}')]);
    expect(lessonById.has('dk-02')).toBe(false); expect(lessonsOf('docker')[1].n).toBe(2);
    const all = new Map(lessonsOf('docker').map((l) => [l.id, { lesson_id: l.id, read_at: 1, lab_at: 1, quiz_at: 1 }])) as never;
    expect(stagePct(stageById.get('docker')!, lessons, all, full)).toBeCloseTo(1);
    expect(lessons.every((l) => l.prereqs.every((x) => lessonById.has(x)))).toBe(true);
  });
  it('drops a lesson whose stage is gone, and survives broken rows and drafts', () => {
    applyContent([row('lesson', 'my-1a', { ...mine(), stage: 'my-gone' }), row('lesson', 'dk-01', '{oops'), { id: 'draft:lesson:dk-03', kind: 'lesson', json: '{"title":"x"}' }]);
    expect(lessons).toEqual(base.lessons);
  });
  it('adds a stage after the path, without touching certificates or levels', () => {
    const st = checkStage({ ar: 'أدوات AI', courses: [{ ar: 'الأساس' }, { ar: 'المتقدم' }, { ar: '' }] }, 'my-st', undefined).item;
    expect(st.courses.map((c) => c.id)).toEqual(['c1', 'c2']);
    applyContent([row('stage', 'my-st', st), row('lesson', 'my-1a', checkLesson({ ...blankLesson('my-st'), title: 'x', simple: 'y', course: 'المتقدم' }, 'my-1a', stages.concat(st)).item), row('lesson', 'my-2b', mine())]);
    expect(stages.at(-1)).toMatchObject({ id: 'my-st', n: 15, own: true }); expect(lessonById.get('my-1a')!.course).toBe('c2');
    expect(path.stages.length).toBe(14); expect(path.stages.find((s) => s.id === 'docker')!.courses[0].topics).not.toContain('Podman');
    const s = { attempts: [], progress: new Map() } as never;
    expect(certificates(s, path.stages, path.lessons, full).some((c) => c.id === 'my-st')).toBe(false);
    expect(stagePct(stageById.get('my-st')!, lessons, new Map(), full)).toBe(0);
    applyContent([row('stage', 'my-st', st)]); expect(stagePct(stageById.get('my-st')!, lessons, new Map(), full)).toBe(0);
  });
  it('renames a stage of the app but never loses its courses or topics', () => {
    const was = stageById.get('cloud')!, e = checkStage({ ...was, ar: 'السحابة', courses: [{ id: was.courses[0].id, ar: 'اسم' }] }, 'cloud', was).item;
    applyContent([row('stage', 'cloud', e)]);
    const now = stageById.get('cloud')!;
    expect(now.ar).toBe('السحابة'); expect(now.courses.map((c) => c.id).sort()).toEqual(was.courses.map((c) => c.id).sort());
    expect(now.courses.flatMap((c) => c.topics).length).toBe(base.stages.find((s) => s.id === 'cloud')!.courses.flatMap((c) => c.topics).length);
    expect(lessonsOf('cloud').length).toBe(base.lessons.filter((l) => l.stage === 'cloud').length);
  });
});

describe('a lesson without every part', () => {
  it('is finished by the parts it has', () => {
    const l = mine({ quiz: [{ kind: 'tf', q: 'a', answer: true, explain: 'b' }] });
    expect(l.lab.steps).toEqual([]); expect(lessonPct(l, p(l.id, {}), full)).toBeCloseTo(0.43); expect(lessonPct(l, p(l.id, { quiz_at: 1 }), full)).toBe(1);
    expect(lessonPct(mine(), p('my-1a', {}), full)).toBe(1);
  });
  it('counts for skills only when there is something to test', () => {
    const st = { ...stageById.get('docker')!, courses: [{ id: 'main', ar: '', en: '', topics: ['Podman'] }] }, s = (x: object) => ({ progress: p('my-1a', x) }) as never;
    expect(stageMastery(st, [mine()], s({ lab_at: 1, quiz_at: 1, best_score: 1 }))).toBe(0);
    expect(stageMastery(st, [mine({ quiz: [{ kind: 'tf', q: 'a', answer: true, explain: 'b' }] })], s({ quiz_at: 1, best_score: 0.9 }))).toBeCloseTo(0.9);
  });
});

describe('checking what was typed or pasted', () => {
  it('stops an empty lesson and one without a title or a stage', () => {
    const stops = (x: unknown) => checkLesson(x, 'my-1', stages).problems.filter((y) => y.stop).length;
    expect(stops({})).toBe(3); expect(stops(null)).toBe(3); expect(stops({ title: 'a', stage: 'it' })).toBe(1);
    expect(stops({ title: 'a', stage: 'Docker', videos: [{ id: 'https://youtu.be/dQw4w9WgXcQ', title: 'v' }] })).toBe(stageById.get('docker')!.en === 'Docker' ? 0 : 1);
    expect(stops({ title: 'a', stage: stageById.get('it')!.ar, simple: 'x' })).toBe(0);
  });
  it('reads video links, and never makes one up', () => {
    const v = checkLesson({ title: 'a', stage: 'it', videos: [{ url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3', title: 'v' }, { id: 'https://evil.example/x', title: 'bad' }, { id: 'dQw4w9WgXcQ', title: '' }] }, 'my-1', stages);
    expect(v.item.videos).toEqual([{ id: 'dQw4w9WgXcQ', title: 'v', channel: '', lang: 'ar', level: 1, about: '' }]); expect(v.problems.some((x) => x.ar.startsWith('2 '))).toBe(true);
  });
  it('keeps only questions that can be answered, and says how many were dropped', () => {
    const c = checkLesson({ title: 'a', stage: 'it', simple: 'x', quiz: [{ kind: 'mcq', q: 'q', options: ['a', 'a', 'b'], explain: 'e' }, { kind: 'mcq', q: 'q', options: ['a'], explain: 'e' }, { kind: 'order', q: 'o', items: ['1', '2'] }, { kind: 'fill', q: 'f', accept: 'ls\nls -a' }, { kind: 'tf', q: 't' }, { kind: 'mcq', level: 1, q: '', options: ['', '', ''], explain: '' }] }, 'my-1', stages);
    expect(c.item.quiz.map((q) => q.kind)).toEqual(['mcq', 'fill']); expect(c.item.quiz[0]).toMatchObject({ options: ['a', 'b'] }); expect(c.item.quiz[1]).toMatchObject({ accept: ['ls', 'ls -a'] });
    expect(new Set(c.item.quiz.map((q) => q.id)).size).toBe(2); expect(c.problems.some((x) => x.ar.startsWith('3 '))).toBe(true);
  });
  it('refuses links that are not web pages and warns about cloud cost', () => {
    const c = checkLesson({ title: 'a', stage: 'it', simple: 'x', sources: [{ t: 'x', url: 'javascript:alert(1)' }, { t: 'y', url: 'https://docs.docker.com' }], lab: { steps: [{ do: 'x', cmd: 'terraform apply', explain: 'y' }], verify: 'v' } }, 'my-1', stages);
    expect(c.item.sources).toEqual([{ t: 'y', url: 'https://docs.docker.com/' }]); expect(c.problems.some((x) => x.ar.includes('التكلفة'))).toBe(true);
  });
  it('accepts every lesson and project of the app without losing anything', () => {
    for (const l of base.lessons) { const c = checkLesson(l, l.id, stages, l); expect(c.problems.filter((x) => x.stop), l.id).toEqual([]); expect(c.item.quiz, l.id).toEqual(l.quiz.map((q) => Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined)))); expect(c.item.sections.length, l.id).toBe(l.sections.length); expect(c.item.sections.map((s) => s.diagram), l.id).toEqual(l.sections.map((s) => s.diagram)); expect(c.item.videos, l.id).toEqual(l.videos); expect(c.item.lab.steps, l.id).toEqual(l.lab.steps.map((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.trim()])))); }
    for (const x of base.projects) { const c = checkProject(x, x.id, stages); expect(c.problems, x.id).toEqual([]); expect(c.item.steps.length).toBe(x.steps.length); expect(c.item.rubric).toEqual(x.rubric); }
  });
});

describe('import and export', () => {
  it('comes back the same through a file', () => {
    const l = mine(), t = unpack(pack([{ kind: 'lesson', id: 'my-1a', data: l as never }, { kind: 'stage', id: 'my-s1', data: { ar: 'x' } }, { kind: 'lesson', id: 'dk-02', data: {}, hidden: true }]));
    expect(t.map((x) => x.kind)).toEqual(['stage', 'lesson', 'lesson']); expect(t[1].data).toEqual(JSON.parse(JSON.stringify(l))); expect(t[2]).toMatchObject({ id: 'dk-02', hidden: true });
  });
  it('reads an answer with words and a code fence around it', () => {
    const j = JSON.stringify({ title: 'Podman', stage: 'docker', sections: [{ h: 'a', md: 'use {x} and ```code```' }] });
    expect(unpack(`أكيد، اتفضل:\n\`\`\`json\n${JSON.stringify({ title: 'P', simple: 'x' })}\n\`\`\`\nتمام؟`)[0]).toMatchObject({ kind: 'lesson', data: { title: 'P' } });
    expect(unpack(`Here it is: ${j} Done.`)[0].data.title).toBe('Podman'); expect(unpack(`[${j},${j}]`).length).toBe(2);
    expect(unpack(JSON.stringify({ title: 'مشروع', steps: [{ do: 'x' }], rubric: ['y'] }))[0].kind).toBe('project');
  });
  it('says when there is nothing to read', () => {
    expect(() => unpack('سلام')).toThrow('not-json'); expect(() => unpack('{"a":1}')).toThrow('nothing'); expect(() => unpack('{"title":"x", "simple": ')).toThrow('not-json');
  });
  it('asks an AI for a shape that this app reads', () => {
    const ask = aiRequest({ topic: 'Podman', stage: stageById.get('docker')!, level: 'beginner', questions: 8 }), shape = unpack(ask)[0];
    expect(shape.kind).toBe('lesson'); const c = checkLesson({ ...shape.data, simple: 'x' }, 'my-1', stages);
    expect(c.problems.some((x) => x.stop)).toBe(false); expect(c.item.quiz[0].kind).toBe('mcq'); expect(c.item.videos).toEqual([]); expect(ask).toContain('متألفش روابط');
  });
  it('gives every piece its own number', () => { expect(new Set(Array.from({ length: 50 }, (_, i) => newId(1e12 + i, i / 50))).size).toBe(50); expect(newId()).toMatch(/^my-[a-z0-9]+$/); });
});
