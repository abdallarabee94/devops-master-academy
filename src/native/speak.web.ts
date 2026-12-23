import { ask, call, inShell } from './host.web';
import type { Voice } from './speak';

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
/** The phone's own voice in the APK, and the browser's or Windows' in a tab. No account, no key, no cost. */
export const canSpeak = inShell || synth !== null;

/** Egyptian first, then any Arabic one. The list can arrive a moment after the page. */
const pick = () => { const ar = synth!.getVoices().filter((v) => /^ar\b/i.test(v.lang)); return ar.find((v) => /eg/i.test(v.lang)) ?? ar[0]; };
export async function arabicVoice(): Promise<Voice> {
  if (inShell) return ask<Voice>('voice');
  if (!synth) return 'none';
  for (let i = 0; i < 10 && !synth.getVoices().length; i++) await new Promise((ok) => setTimeout(ok, 150));
  return pick() ? 'ok' : 'none';
}
let stop: (() => void) | null = null;
export function speak(text: string, rate: number): Promise<boolean> {
  if (inShell) return ask<boolean>('speak', text, rate);
  return new Promise((ok, no) => {
    const u = new SpeechSynthesisUtterance(text), v = pick();
    if (v) u.voice = v;
    u.lang = v?.lang ?? 'ar-EG'; u.rate = rate;
    const end = (said: boolean) => { if (stop === cancel) stop = null; ok(said); };
    const cancel = () => end(false);
    stop = cancel;
    u.onend = () => end(true);
    u.onerror = (e) => (e.error === 'canceled' || e.error === 'interrupted' ? end(false) : no(new Error(e.error)));
    synth!.speak(u);
  });
}
export function hush() {
  if (inShell) { call('hush'); return; }
  const s = stop;
  stop = null; s?.();
  synth?.cancel();
}
