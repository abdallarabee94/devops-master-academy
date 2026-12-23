import type { Lesson } from '../content/types';
import { blocks } from '../ui/text';

/** One heading of a lesson and what is said under it. */
export interface Spoken { h: string; lines: string[] }
/** Voices stop in the middle of long texts, so nothing longer than this is sent at once. */
export const maxSpoken = 220;

/** Marks that are for the eye only. What is left reads as a sentence. */
const clean = (s: string) => s.replace(/[\u200e\u200f\u2066-\u2069]/g, '').replace(/\s*(?:->|=>|→|←)\s*/g, '، ').replace(/[`*#|<>{}[\]"“”]/g, ' ').replace(/\s+/g, ' ').trim();
/** Cut at the end of a sentence, then at a comma, then at a space. */
export function cut(s: string): string[] {
  const out: string[] = [];
  let rest = clean(s);
  while (rest.length > maxSpoken) {
    const part = rest.slice(0, maxSpoken);
    const at = [/^.*[.!؟?:](?=\s)/s, /^.*[،,؛;](?=\s)/s, /^.*(?=\s)/s].map((r) => r.exec(part)?.[0].length ?? 0).find((n) => n > 40) ?? maxSpoken;
    out.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  if (/[\p{L}\p{N}]/u.test(rest)) out.push(rest);
  return out;
}
/** Paragraphs and lists are read; code is left for the eyes. */
const md = (s: string) => blocks(s).flatMap((b) => (b.k === 'code' ? [] : cut(b.parts.map((x) => x.s).join(''))));

/** The reading part of a lesson as a voice should say it, in the order it is on the screen. */
export function spoken(l: Lesson): Spoken[] {
  const all: Spoken[] = [
    { h: 'هتتعلم إيه', lines: l.objectives.flatMap(md) },
    { h: 'ببساطة', lines: md(l.simple) },
    { h: 'ليه محتاجين ده؟', lines: md(l.why) },
    { h: 'بيتستخدم فين في الشغل؟', lines: md(l.where) },
    { h: 'مثال من الواقع', lines: md(l.example) },
    ...l.sections.map((s) => ({ h: clean(s.h), lines: md(s.md) })),
    { h: 'أخطاء شائعة', lines: l.mistakes.flatMap((m) => [...md(`الغلط: ${m.m}`), ...md(`الصح: ${m.fix}`)]) },
    { h: 'مصطلحات', lines: l.terms.flatMap((x) => md(`${x.t}: ${x.ar}`)) },
    { h: 'الملخص', lines: l.summary.flatMap(md) },
  ];
  return all.filter((x) => x.lines.length);
}
