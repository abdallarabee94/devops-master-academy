import { contentVersion, interview, lessons, projects } from './index';
import { plain } from '../ui/text';
import type { Command } from './types';

export interface Hit { kind: 'lesson' | 'command' | 'term' | 'video' | 'lab' | 'project' | 'interview'; key: string; title: string; sub: string; lessonId: string; cmd?: Command; text: string }
/** Arabic letters have several shapes and optional marks; search ignores the difference. */
export const fold = (s: string) => s.toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ');

export const allCommands = () => lessons.flatMap((l) => l.commands.map((c) => ({ ...c, lesson: l })));
export const allTerms = () => lessons.flatMap((l) => l.terms.map((x) => ({ ...x, lesson: l })));
let index: Hit[] = [], built = -1;
function build(): Hit[] {
  const h: Hit[] = [];
  for (const l of lessons) {
    h.push({ kind: 'lesson', key: l.id, title: l.title, sub: l.en, lessonId: l.id, text: fold([l.title, l.en, l.topics.join(' '), plain(l.simple), ...l.sections.map((s) => `${s.h} ${plain(s.md)}`)].join(' ')) });
    if (l.lab.steps.length) h.push({ kind: 'lab', key: `${l.id}-lab`, title: l.lab.title, sub: l.title, lessonId: l.id, text: fold(`${l.lab.title} ${plain(l.lab.goal)}`) });
    l.commands.forEach((c, i) => h.push({ kind: 'command', key: `${l.id}-c${i}`, title: c.c, sub: plain(c.d), lessonId: l.id, cmd: c, text: fold(`${c.c} ${c.ex ?? ''} ${plain(c.d)}`) }));
    l.terms.forEach((x, i) => h.push({ kind: 'term', key: `${l.id}-t${i}`, title: x.t, sub: plain(x.ar), lessonId: l.id, text: fold(`${x.t} ${plain(x.ar)}`) }));
    l.videos.forEach((v) => h.push({ kind: 'video', key: `${l.id}-${v.id}`, title: v.title, sub: v.channel, lessonId: l.id, text: fold(`${v.title} ${v.channel} ${v.about}`) }));
  }
  for (const p of projects) h.push({ kind: 'project', key: `p-${p.id}`, title: p.title, sub: p.en, lessonId: p.id, text: fold([p.title, p.en, p.tools.join(' '), plain(p.desc)].join(' ')) });
  for (const a of interview) for (const x of a.items) h.push({ kind: 'interview', key: x.id, title: plain(x.q), sub: a.ar, lessonId: a.id, text: fold(`${plain(x.q)} ${a.en} ${plain(x.a)}`) });
  return h;
}
/** All the words must be there; a match in the title comes first. */
export function search(q: string, limit = 60): Hit[] {
  const words = fold(q).split(' ').filter(Boolean);
  if (!words.length) return [];
  if (built !== contentVersion()) { index = build(); built = contentVersion(); }
  const score = (h: Hit) => { const t = fold(h.title); return (t.startsWith(words[0]) ? 0 : words.every((w) => t.includes(w)) ? 1 : 2); };
  return index.filter((h) => words.every((w) => h.text.includes(w))).sort((a, b) => score(a) - score(b)).slice(0, limit);
}
