import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import type { PlayerProps } from './Player';

const YT = 'https://www.youtube.com';
/** YouTube's own embedded player. It reports where it is through window messages, so no script of theirs runs in our page. */
export function Player({ id, start, onState, onTime, onEnd, onError }: PlayerProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const cb = useRef({ onState, onTime, onEnd, onError });
  useEffect(() => { cb.current = { onState, onTime, onEnd, onError }; });
  useEffect(() => {
    let heard = false, playing = false, s = 0, d = 0, saved = -1;
    const save = () => { if (s > 0 && Math.abs(s - saved) >= 1) { saved = s; cb.current.onTime(s, d); } };
    const hello = setInterval(() => { if (heard) clearInterval(hello); else frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), YT); }, 500);
    const tick = setInterval(() => { if (playing) save(); }, 10_000);
    const listen = (e: MessageEvent) => {
      if (e.origin !== YT || e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      let m: { event?: string; info?: unknown };
      try { m = JSON.parse(e.data); } catch { return; }
      heard = true;
      if (m.event === 'onError') { cb.current.onError(); return; }
      if (!m.info || typeof m.info !== 'object') return;
      const i = m.info as { playerState?: number; currentTime?: number; duration?: number };
      if (Number.isFinite(i.duration)) d = i.duration!;
      if (Number.isFinite(i.currentTime)) s = i.currentTime!;
      if (i.playerState === undefined) return;
      const on = i.playerState === 1;
      if (on !== playing) { playing = on; cb.current.onState(on); }
      if (i.playerState === 2) save();
      if (i.playerState === 0) cb.current.onEnd();
    };
    window.addEventListener('message', listen);
    return () => { clearInterval(hello); clearInterval(tick); window.removeEventListener('message', listen); if (playing) { save(); cb.current.onState(false); } };
  }, [id]);
  const q = new URLSearchParams({ enablejsapi: '1', playsinline: '1', autoplay: '1', start: String(Math.max(0, Math.round(start))), origin: location.origin, widget_referrer: location.origin });
  // `start` may change while it plays; the address must not, or the video would jump back.
  const src = useRef(`${YT}/embed/${encodeURIComponent(id)}?${q}`);
  return (
    <View style={{ aspectRatio: 16 / 9, backgroundColor: '#000' }}>
      <iframe ref={frame} title="YouTube" src={src.current} style={{ border: 0, width: '100%', height: '100%' }} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
    </View>
  );
}
