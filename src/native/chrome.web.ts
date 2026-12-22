import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { touched } from '../state/study';
import { call, inShell, setBack, setGo } from './host.web';
export function useSystemChrome(bg: string, dark: boolean, accent: string) {
  useEffect(() => { // what a browser draws by itself and a phone app doesn't: black focus rings and blue taps
    const s = document.createElement('style');
    s.textContent = `*{-webkit-tap-highlight-color:transparent}input:focus,textarea:focus{outline:2px solid ${accent};outline-offset:-1px}`
      + (inShell ? '' : `:focus-visible{outline:2px solid ${accent};outline-offset:2px;border-radius:8px}[role=button]:hover,[role=link]:hover,[role=tab]:hover{filter:brightness(${dark ? 1.18 : 0.965})}*{scrollbar-width:thin}`);
    document.head.appendChild(s);
    return () => s.remove();
  }, [accent, dark]);
  useEffect(() => (inShell ? undefined : keyboard()), []);
  useEffect(() => {
    document.body.style.backgroundColor = bg;
    if (inShell) call('theme', bg, dark);
  }, [bg, dark]);
  useEffect(() => {
    setGo((path) => router.push(path as Href));
    setBack(() => {
      if (router.canGoBack()) { router.back(); return true; }
      if (location.pathname !== '/' && location.pathname !== '/welcome') { router.replace('/'); return true; }
      return false; // the first screen: Android closes the app
    });
  }, []);
}
/** Mouse and keyboard on a laptop. Reading time counts while the mouse, the wheel or the keys are in use. */
function keyboard() {
  const keys = (e: KeyboardEvent) => {
    touched();
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement | null)?.tagName ?? '');
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/') { e.preventDefault(); router.navigate('/search'); }
    else if (/^[1-9]$/.test(e.key)) { // the choices of a question on the screen
      const shown = [...document.querySelectorAll<HTMLElement>('[role=radio]')].filter((x) => x.checkVisibility());
      shown[Number(e.key) - 1]?.click();
    }
    else if (e.key === 'Escape' && router.canGoBack()) router.back();
  };
  const opts = { passive: true, capture: true };
  const seen = ['pointerdown', 'pointermove', 'wheel'] as const;
  seen.forEach((n) => addEventListener(n, touched, opts));
  addEventListener('keydown', keys);
  return () => { seen.forEach((n) => removeEventListener(n, touched, opts)); removeEventListener('keydown', keys); };
}
