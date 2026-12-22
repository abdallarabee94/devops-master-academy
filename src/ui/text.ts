const RLM = '\u200F', LRM = '\u200E', LRI = '\u2066', PDI = '\u2069';
/** A paragraph that starts with an English word would be laid out left to right; this mark keeps it Arabic. */
export const asRtl = (s: string) => s.split('\n').map((x) => RLM + (/^\d+ ?\/ ?\d+$/.test(x) ? LRI + x + PDI : x.replace(/ · /g, ` ${RLM}·${RLM} `))).join('\n');
export const asLtr = (s: string) => s.split('\n').map((x) => LRM + x).join('\n');
/** Keeps a command or path in one piece inside Arabic text. */
export const isolate = (s: string) => LRI + s + PDI;

export type Inline = { k: 'text' | 'bold' | 'code'; s: string };
export type Block =
  | { k: 'p' | 'li' | 'h' | 'quote'; parts: Inline[]; n?: string }
  | { k: 'code'; lang: string; s: string };

export function inline(s: string): Inline[] {
  const out: Inline[] = [];
  for (const m of s.matchAll(/`([^`]+)`|\*\*([^*]+)\*\*|([^`*]+|[`*])/g)) {
    if (m[1] !== undefined) out.push({ k: 'code', s: m[1] });
    else if (m[2] !== undefined) out.push({ k: 'bold', s: m[2] });
    else if (out.at(-1)?.k === 'text') out[out.length - 1].s += m[3];
    else out.push({ k: 'text', s: m[3] });
  }
  return out;
}
/** `keepLines` is for the learner's own notes, where each line stays on its own. */
/** The small part of Markdown the lessons use: paragraphs, lists, ### headings, > notes and ``` code. */
export function blocks(md: string, keepLines = false): Block[] {
  const out: Block[] = [];
  const lines = md.replace(/\r/g, '').split('\n');
  let p: string[] = [];
  const flush = () => { if (p.length) out.push({ k: 'p', parts: inline(p.join(' ')) }); p = []; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.trimStart().startsWith('```')) {
      flush();
      const lang = l.trim().slice(3); const code: string[] = [];
      for (i++; i < lines.length && !lines[i].trimStart().startsWith('```'); i++) code.push(lines[i]);
      out.push({ k: 'code', lang, s: code.join('\n') });
      continue;
    }
    const li = /^\s*(?:-|(\d+)\.)\s+(.*)$/.exec(l);
    if (li) { flush(); out.push({ k: 'li', n: li[1], parts: inline(li[2]) }); }
    else if (l.startsWith('### ')) { flush(); out.push({ k: 'h', parts: inline(l.slice(4)) }); }
    else if (l.startsWith('> ')) { flush(); out.push({ k: 'quote', parts: inline(l.slice(2)) }); }
    else if (!l.trim()) flush();
    else { p.push(l.trim()); if (keepLines) flush(); }
  }
  flush();
  return out;
}
export const plain = (md: string) => blocks(md).map((b) => (b.k === 'code' ? b.s : b.parts.map((x) => x.s).join(''))).join(' ');

/** Accepts the usual YouTube link shapes and returns the 11 character id. */
export function youtubeId(link: string): string | null {
  const m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/.exec(link.trim());
  return m ? m[1] : null;
}
