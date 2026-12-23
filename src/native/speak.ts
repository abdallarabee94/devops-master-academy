/** Expo Go has no voice of its own here, so listening works in the APK and in a browser. */
export type Voice = 'ok' | 'none';
export const canSpeak = false;
export async function arabicVoice(): Promise<Voice> { return 'none'; }
/** True when the text was said to its end, false when it was stopped. */
export async function speak(_text: string, _rate: number): Promise<boolean> { return false; }
export function hush() { /* nothing is being said */ }
