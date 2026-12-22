import { call, inShell } from './host.web';
export async function openLink(url: string): Promise<unknown> {
  if (inShell) return call('open', url);
  return window.open(url, '_blank', 'noopener');
}
