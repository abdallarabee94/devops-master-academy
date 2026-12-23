/** A file kept as text: `data:MIME;name=NAME;size=BYTES;base64,DATA`. The start alone tells what it is. */
export interface Attached { name: string; mime: string; size: number }
export const maxName = 80;

/** A name that is safe on any device, with its ending kept. */
export function safeName(s: string) {
  const x = s.replace(/[\\/:*?"<>|\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '_').replace(/^\.+/, '').trim() || 'file';
  if (x.length <= maxName) return x;
  const dot = x.lastIndexOf('.'), end = dot > 0 && x.length - dot <= 10 ? x.slice(dot) : '';
  return Array.from(x.slice(0, maxName - end.length)).filter((ch) => !/[\ud800-\udfff]/.test(ch) || ch.length === 2).join('') + end;
}
export function wrap(name: string, data: string): string {
  const at = data.indexOf(';base64,'), body = data.slice(at + 8);
  const mime = /^[\w.+-]+\/[\w.+-]+$/.exec(data.slice(5, at).split(';')[0])?.[0] ?? 'application/octet-stream';
  const size = Math.floor((body.length * 3) / 4) - (body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0);
  return `data:${mime};name=${encodeURIComponent(safeName(name))};size=${size};base64,${body}`;
}
export function head(s: string | null): Attached | null {
  const m = /^data:([^;,]+);name=([^;,]*);size=(\d+);base64,/.exec(s ?? '');
  if (!m) return null;
  try { return { mime: m[1], name: safeName(decodeURIComponent(m[2])), size: +m[3] }; } catch { return null; }
}
export const body = (s: string) => s.slice(s.indexOf(';base64,') + 8);
export const sizeText = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);
