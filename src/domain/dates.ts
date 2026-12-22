import { dayKey } from '../db/repo';

export const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
export const plusDays = (day: string, n: number) => dayKey(addDays(fromKey(day), n));
/** Whole days from a to b; daylight saving doesn't matter because both are noon. */
export const daysBetween = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000);
/** Weeks start on Saturday, as they do in Egypt. */
export const weekStart = (d: Date) => addDays(d, -((d.getDay() + 1) % 7));
