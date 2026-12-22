import { lessonById, stageById } from '../content';
import type { Note } from '../db/repo';
import type { Certificate } from '../domain/awards';

const esc = (s: string) => s.replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]!);
const page = (title: string, css: string, body: string) => `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc(title)}</title><style>*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Cairo,"Noto Naskh Arabic","Noto Sans Arabic",sans-serif;color:#131B33;margin:0;line-height:1.7}${css}</style></head><body>${body}</body></html>`;
export const dateText = (n: number) => new Date(n).toLocaleDateString('en-GB');

export function certificateHtml(x: Certificate, name: string) {
  const css = '@page{size:A4 landscape;margin:0}.c{margin:10mm;height:186mm;border:3mm solid #0F1B3D;outline:1mm solid #0B7A75;outline-offset:-5mm;padding:16mm;text-align:center}h1{font-size:15mm;margin:0;color:#0F1B3D}.n{font-size:13mm;font-weight:700;color:#0B7A75;margin:4mm 0;border-bottom:.4mm solid #DCE2EF;display:inline-block;padding:0 12mm}.p{font-size:6mm;margin:1mm}.k{font-size:9mm;font-weight:700}.s{font-size:4.2mm;color:#55607E;margin-top:9mm}';
  return page('Certificate', css, `<div class="c"><div class="p">DevOps Master Academy</div><h1>شهادة إتمام</h1><div class="p">خلص بنجاح</div><div class="n">${esc(name)}</div><div class="p">كل دروس وتدريبات واختبارات</div><div class="k">${esc(x.ar)}</div><div class="p" dir="ltr">${esc(x.en)}</div><div class="p">${x.score === null ? '' : `نتيجة الامتحان ${Math.round(x.score * 100)}%، `}بتاريخ <span dir="ltr">${dateText(x.date!)}</span></div><div class="s">شهادة إتمام تعليمية شخصية من التطبيق، وليست شهادة مهنية معتمدة.<br>A personal completion certificate, not a professional accreditation.</div></div>`);
}

/** Notes grouped the way the path is: stage, then lesson. */
function groups(notes: Note[]) {
  const m = new Map<string, { stage: string; lesson: string; list: Note[] }>();
  for (const n of notes) {
    const l = n.lesson_id ? lessonById.get(n.lesson_id) : undefined, k = l?.id ?? '';
    if (!m.has(k)) m.set(k, { stage: l ? stageById.get(l.stage)!.ar : 'ملاحظات عامة', lesson: l?.title ?? '', list: [] });
    m.get(k)!.list.push(n);
  }
  return [...m.values()];
}
export const notesText = (notes: Note[]) => '\uFEFF' + groups(notes).map((g) => `${g.stage}${g.lesson ? ` / ${g.lesson}` : ''}\r\n${'='.repeat(30)}\r\n` + g.list.map((n) => `[${dateText(n.updated_at)}]\r\n${n.body.replace(/\r?\n/g, '\r\n')}\r\n`).join('\r\n')).join('\r\n\r\n');
const mark = (s: string) => esc(s).replace(/```\w*\n([\s\S]*?)\n?```\n?/g, '<pre dir="ltr">$1</pre>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`\n]+)`/g, '<code dir="ltr">$1</code>');
export const notesHtml = (notes: Note[], photos: Map<number, string[]>) => page('ملاحظاتي', '@page{size:A4;margin:16mm}body{font-size:12pt}pre,code{font-family:monospace;background:#EDF1F9;border-radius:4px;unicode-bidi:isolate}pre{padding:3mm;white-space:pre-wrap;text-align:left}h1{color:#0F1B3D}h2{color:#0B7A75;border-bottom:1px solid #DCE2EF;margin-top:8mm}.n{white-space:pre-wrap;unicode-bidi:plaintext;border:1px solid #DCE2EF;border-radius:8px;padding:4mm;margin:3mm 0;break-inside:avoid-page}.d{color:#55607E;font-size:80%}img{max-width:100%;max-height:120mm;display:block;margin-top:3mm}',
  `<h1>ملاحظاتي في DevOps Master Academy</h1>${groups(notes).map((g) => `<h2>${esc(g.stage)}${g.lesson ? `، ${esc(g.lesson)}` : ''}</h2>${g.list.map((n) => `<div class="n">${mark(n.body)}<div class="d" dir="ltr">${dateText(n.updated_at)}</div>${(photos.get(n.id) ?? []).map((p) => `<img src="${esc(p)}">`).join('')}</div>`).join('')}`).join('')}`);
