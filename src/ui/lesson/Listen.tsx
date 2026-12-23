import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Lesson } from '../../content/types';
import { spoken } from '../../domain/speech';
import { inApp } from '../../native/files';
import { arabicVoice, canSpeak, hush, speak } from '../../native/speak';
import { touched } from '../../state/study';
import { useStore } from '../../state/store';
import { Btn, Card, Chip, Icon, IconBtn, Row, T } from '../kit';

const rates = [0.8, 1, 1.25, 1.5];
/** Reads the lesson aloud with the device's own voice, heading by heading. */
export function Listen({ l }: { l: Lesson }) {
  const { t, say, snap, act, rtl, theme: { c } } = useStore();
  const parts = useMemo(() => spoken(l), [l]);
  const [at, setAt] = useState<[number, number]>([0, 0]);
  const [on, setOn] = useState(false), [none, setNone] = useState(false), [busy, setBusy] = useState(false);
  const saved = Number(snap.settings.voiceRate), rate = rates.includes(saved) ? saved : 1;
  const run = useRef(0), speed = useRef(rate);
  useEffect(() => { speed.current = rate; }, [rate]);
  const pause = useCallback(() => { if (!run.current) return; run.current = 0; setOn(false); hush(); }, []);
  useFocusEffect(useCallback(() => pause, [pause])); // leaving the lesson ends the voice
  useEffect(() => { pause(); setAt([0, 0]); }, [l.id, pause]);
  if (!canSpeak || !parts.length) return null;

  const play = async (from: [number, number]) => {
    const me = run.current = Date.now() + Math.random();
    let [i, j] = from;
    setAt(from); setOn(true);
    try {
      for (; i < parts.length; i++, j = 0) {
        if (j === 0 && !(await speak(parts[i].h, speed.current))) return;
        for (; j < parts[i].lines.length; j++) {
          if (run.current !== me) return;
          setAt([i, j]); touched(); // listening is study time too
          if (!(await speak(parts[i].lines[j], speed.current))) return;
        }
      }
      if (run.current === me) setAt([0, 0]);
    } catch { if (run.current === me) say(t('الصوت وقف. جرب تاني.', 'The voice stopped. Try again.')); }
    finally { if (run.current === me) { run.current = 0; setOn(false); } }
  };
  const start = async () => {
    setBusy(true);
    const v = await arabicVoice().catch(() => 'none' as const);
    setBusy(false); setNone(v === 'none');
    if (v === 'ok') void play(at);
  };
  const jump = (d: number) => { const i = Math.min(parts.length - 1, Math.max(0, at[0] + d)), was = !!run.current; pause(); setAt([i, 0]); if (was) void play([i, 0]); };
  return (
    <Card>
      <Row><Icon n="headset" color={c.accent} /><T w="b" style={{ flex: 1 }}>{t('اسمع الدرس', 'Listen to the lesson')}</T><T size={12} color={c.sub}>{at[0] + 1} / {parts.length}</T></Row>
      <T size={14} color={c.sub}>{parts[at[0]]?.h}</T>
      <Row style={{ justifyContent: 'center' }}>
        <IconBtn n={rtl ? 'play-skip-forward' : 'play-skip-back'} color={c.accent} label={t('الجزء اللي قبله', 'Previous part')} onPress={() => jump(-1)} />
        <Btn small icon={on ? 'pause' : 'play'} title={on ? t('وقف', 'Pause') : at[0] || at[1] ? t('كمل', 'Continue') : t('شغل الصوت', 'Play')} disabled={busy} onPress={() => (on ? pause() : void start())} />
        <IconBtn n={rtl ? 'play-skip-back' : 'play-skip-forward'} color={c.accent} label={t('الجزء اللي بعده', 'Next part')} onPress={() => jump(1)} />
      </Row>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>{rates.map((r) => <Chip key={r} title={`${r}x`} on={r === rate} onPress={() => { speed.current = r; void act((x) => x.setSetting('voiceRate', String(r))); }} />)}</Row>
      {none ? <T size={14} color={c.warn}>{inApp
        ? t('الموبايل مفيهوش صوت عربي. من إعدادات الموبايل دور على Text-to-speech، ونزل اللغة العربية، وارجع جرب.', 'This phone has no Arabic voice. In the phone settings look for Text-to-speech, add Arabic, then try again.')
        : t('المتصفح ده مفيهوش صوت عربي. جرب Edge، أو ضيف صوت عربي من إعدادات Windows، قسم Speech.', 'This browser has no Arabic voice. Try Edge, or add an Arabic voice in the Speech settings of Windows.')}</T>
        : <T size={12} color={c.sub}>{t('ده صوت جهازك نفسه، من غير أي خدمة. الأوامر بتتشاف على الشاشة ومش بتتقري.', 'This is your device\'s own voice, with no outside service. Commands stay on the screen and are not read.')}</T>}
    </Card>);
}
