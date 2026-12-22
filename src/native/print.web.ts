import { call, inShell } from './host.web';

export const canPrint = true;
export async function printHtml(title: string, html: string): Promise<void> {
  if (inShell) { call('print', title, html); return; }
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;width:0;height:0;border:0';
  f.srcdoc = html;
  await new Promise<void>((ok) => { f.onload = () => ok(); document.body.appendChild(f); });
  f.contentWindow?.print();
  setTimeout(() => f.remove(), 60_000);
}
