import { ask, call, inShell } from './host.web';

export const canSave = true, canShare = inShell;
/** Where the learner's data is, in words. */
export const here = inShell ? { ar: 'الموبايل', en: 'phone' } : { ar: 'المتصفح ده', en: 'browser' };
/** Asks where to keep the file. False when the person closed the window. */
export async function saveText(name: string, mime: string, text: string): Promise<boolean> {
  if (inShell) return ask<boolean>('save', name, mime, text);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: mime }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  return true;
}
export async function shareText(name: string, mime: string, text: string) {
  if (inShell) call('share', name, mime, text); else await saveText(name, mime, text);
}
export function pickText(): Promise<string | null> {
  if (inShell) return ask<string | null>('pick');
  return new Promise((ok) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = '.json,application/json,text/*';
    i.onchange = () => (i.files?.[0] ? void i.files[0].text().then(ok) : ok(null));
    i.oncancel = () => ok(null);
    i.click();
  });
}
/** A picture as a data address, made smaller so that notes and backups stay light. */
export async function pickImage(): Promise<string | null> {
  const file = await new Promise<File | null>((ok) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = 'image/*'; i.style.display = 'none';
    i.onchange = () => { ok(i.files?.[0] ?? null); i.remove(); };
    i.oncancel = () => { ok(null); i.remove(); };
    document.body.appendChild(i); // some WebViews drop a field that isn't on the page
    i.click();
  });
  if (!file) return null;
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => { throw new Error('الملف ده مش صورة أقدر أفتحها'); });
    const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.75);
  } finally { URL.revokeObjectURL(url); }
}
