import { ask, call, inShell } from './host.web';
import type { Reminder } from './notify';

/** The phone's own alarms, set by android-shell/…/Reminders.java. A plain browser tab has none. */
export const canNotify = inShell;
export const askNotify = (): Promise<boolean> => (inShell ? ask<boolean>('askNotify') : Promise.resolve(false));
export const notifyAllowed = () => inShell && call<boolean>('notifyAllowed');
export function setReminders(list: Reminder[]) { if (inShell) call('remind', list); }
