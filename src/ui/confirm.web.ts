import { ask, inShell } from '../native/host.web';
export function confirm(title: string, body: string, yes: string, no: string): Promise<boolean> {
  return inShell ? ask<boolean>('confirm', title, body, yes, no) : Promise.resolve(window.confirm(`${title}\n${body}`));
}
