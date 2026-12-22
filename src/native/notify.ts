/** Expo Go on Android can't be relied on for reminders, so they work in the APK only. The settings screen says so. */
export interface Reminder { id: number; at: number; title: string; body: string; path: string }
export const canNotify = false;
export async function askNotify(): Promise<boolean> { return false; }
export const notifyAllowed = () => false;
export function setReminders(_list: Reminder[]) { /* nothing to set here */ }
