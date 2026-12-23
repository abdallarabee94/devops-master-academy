import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { interview, interviewById } from '../../content';
import type { InterviewQ } from '../../content/types';
import { detailOf, isGood, marks, pick, type Answered, type Level } from '../../domain/interview';
import { useStudyTimer } from '../../state/study';
import { useStore } from '../../state/store';
import { dirAttr } from '../../ui/dir';
import { ModelAnswer } from '../../ui/interview';
import { Bar, Btn, Card, Empty, H, Rich, Ring, Row, Screen, T } from '../../ui/kit';
import { useInputStyle } from '../../ui/lesson/NotesTab';

const AIM = 120; // seconds: a good spoken answer is one to two minutes
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function Mock() {
  const { id, level, n, off } = useLocalSearchParams<{ id: string; level?: string; n?: string; off?: string }>();
  const { t, snap } = useStore();
  const [round, setRound] = useState(0);
  if (id === 'new') return <Run key={round} level={(Number(level) || 1) as Level} n={Number(n) || 5} off={(off ?? '').split(',')} again={() => setRound((x) => x + 1)} />;
  const a = snap.attempts.find((x) => String(x.id) === id && x.kind === 'interview');
  const rows = a ? detailOf(a).filter((x) => interviewById.has(x.id)) : [];
  return <Screen title={t('مراجعة المقابلة', 'Interview review')}>{rows.length ? <Report rows={rows} /> : <Empty icon="mic" title={t('المقابلة دي مش موجودة', 'No such interview')} body={t('ارجع لصفحة المقابلات.', 'Go back to Interviews.')} />}</Screen>;
}

function Run({ level, n, off, again }: { level: Level; n: number; off: string[]; again: () => void }) {
  const { t, theme: { c }, snap, act, rtl } = useStore();
  useStudyTimer(true);
  const st = useInputStyle();
  const [qs] = useState<InterviewQ[]>(() => pick(interview.filter((a) => !off.includes(a.id)), level, n, marks(snap.attempts)));
  const [i, setI] = useState(0), [mine, setMine] = useState(''), [got, setGot] = useState<number[] | null>(null), [secs, setSecs] = useState(0);
  const [rows, setRows] = useState<Answered[]>([]), [end, setEnd] = useState(false), [busy, setBusy] = useState(false);
  const q = qs[i], thinking = !got && !end;
  useEffect(() => { if (!thinking) return; const h = setInterval(() => setSecs((x) => x + 1), 1000); return () => clearInterval(h); }, [thinking, i]);
  const title = t('مقابلة تجريبية', 'Mock interview');
  if (!q) return <Screen title={title}><Empty icon="mic" title={t('مفيش أسئلة', 'No questions')} body={t('اختار مجال واحد على الأقل.', 'Choose at least one area.')} /></Screen>;
  if (end) return <Screen title={title}><Report rows={rows} /><Btn icon="refresh" title={t('مقابلة تانية', 'Another interview')} onPress={again} /><Btn kind="plain" title={t('ارجع للمقابلات', 'Back to interviews')} onPress={() => router.replace('/interview')} /></Screen>;
  const next = async () => {
    const all = [...rows, { id: q.id, ok: isGood(q, got!), got: got!, ...(mine.trim() ? { mine: mine.trim().slice(0, 3000) } : {}) }];
    if (i + 1 < qs.length) { setRows(all); setI(i + 1); setMine(''); setGot(null); setSecs(0); return; }
    setBusy(true);
    if (await act((r) => r.saveAttempt({ kind: 'interview', ref: `mock-${level}`, passMark: 60, results: all }))) { setRows(all); setEnd(true); }
    setBusy(false);
  };
  return (
    <Screen title={title}>
      <Row><View style={{ flex: 1 }}><Bar value={(i + 1) / qs.length} /></View><T size={13} w="b">{i + 1} / {qs.length}</T></Row>
      <Card style={{ gap: 12 }}><Row><T size={13} color={c.sub} style={{ flex: 1 }}>{t(interviewById.get(q.id)!.area.ar, interviewById.get(q.id)!.area.en)}</T><T w="b" color={secs > AIM ? c.warn : c.sub}>{clock(secs)}</T></Row><Rich md={`**${q.q}**`} size={18} /></Card>
      {got ? <>
        {mine.trim() ? <Card><T size={13} w="b" color={c.sub}>{t('إجابتك', 'Your answer')}</T><T ar>{mine.trim()}</T></Card> : null}
        <Card><ModelAnswer q={q} got={got} onTick={(k) => setGot(got.includes(k) ? got.filter((x) => x !== k) : [...got, k])} /></Card>
        <Btn disabled={busy} title={i + 1 < qs.length ? t('السؤال الجاي', 'Next question') : t('خلص المقابلة', 'Finish')} onPress={() => void next()} />
      </> : <>
        <T color={c.sub}>{t('جاوب بصوت عالي كأن فيه حد قدامك، في دقيقة لدقيقتين. ولو تحب، اكتب أهم النقط.', 'Answer aloud as if someone is there, in one to two minutes. Write the main points if you like.')}</T>
        <TextInput {...dirAttr(rtl ? 'rtl' : 'ltr')} multiline accessibilityLabel={t('إجابتك', 'Your answer')} value={mine} onChangeText={setMine} placeholder={t('إجابتك (اختياري)', 'Your answer (optional)')} placeholderTextColor={c.sub} style={[st, { minHeight: 120, textAlignVertical: 'top' }]} />
        <Btn title={t('خلصت، اعرض الإجابة', 'Done, show the answer')} onPress={() => setGot([])} />
      </>}
    </Screen>);
}

function Report({ rows }: { rows: Answered[] }) {
  const { t, theme: { c } } = useStore();
  const all = rows.map((x) => ({ x, ...interviewById.get(x.id)! })), good = rows.filter((x) => x.ok).length;
  const points = all.reduce((a, y) => a + y.q.p.length, 0), said = rows.reduce((a, x) => a + (x.got?.length ?? 0), 0), v = points ? said / points : 0;
  const weak = [...new Set(all.filter((y) => !y.x.ok).map((y) => y.area))];
  return (<>
    <Card style={{ alignItems: 'center', gap: 10 }}><Ring value={v} size={120} color={v >= 0.6 ? c.ok : c.warn} track={c.raised}><T w="b" size={26} center>{Math.round(v * 100)}%</T></Ring>
      <T w="b" size={18} center>{t(`${good} إجابات كويسة من ${rows.length}`, `${good} good answers of ${rows.length}`)}</T><T color={c.sub} center>{t(`قلت ${said} نقطة من ${points}. الإجابة الكويسة فيها 60% من النقط على الأقل.`, `You covered ${said} of ${points} points. A good answer covers at least 60%.`)}</T></Card>
    {weak.length ? <Card><T w="b">{t('ركز على', 'Work on')}</T>{weak.map((a) => <Btn key={a.id} small kind="soft" title={t(a.ar, a.en)} onPress={() => router.push({ pathname: '/interview/[area]', params: { area: a.id } })} />)}</Card> : null}
    <H icon="list">{t('سؤال بسؤال', 'Question by question')}</H>
    {all.map(({ x, q }, k) => <Card key={x.id} style={{ borderColor: x.ok ? c.ok : c.warn, gap: 10 }}><Rich md={`**${k + 1}. ${q.q}**`} />{x.mine ? <><T size={13} w="b" color={c.sub}>{t('إجابتك', 'Your answer')}</T><T ar>{x.mine}</T></> : null}<ModelAnswer q={q} got={x.got ?? []} /></Card>)}
  </>);
}
