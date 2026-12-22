import { call, inShell } from './host.web';
export async function copy(s: string): Promise<unknown> { return inShell ? call('copy', s) : navigator.clipboard.writeText(s); }
