import { count } from '../ui/count';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { lessonById } from '../content';
import { schedule, type CardItem, type Grade } from '../domain/cards';
import { useCards } from '../state/learn';
import { useStudyTimer } from '../state/study';
import { useStore } from '../state/store';
import { Bar, Btn, Card, CodeBlock, H, Icon, IconBtn, Rich, Row, Screen, T } from '../ui/kit';

export default function Review() {
  const { t, theme: { c } } = useStore();
  const { due, fresh, waiting, doneToday, cards } = useCards();
  const [session, setSession] = useState<CardItem[] | null>(null);
  if (session) return <Session list={session} close={() => setSession(null)} />;
  const n = due.length + fresh.length;
  const Line = ({ a, b }: { a: string; b: number }) => <Row><T style={{ flex: 1 }} color={c.sub}>{a}</T><T w="b">{b}</T></Row>;
  return (
    <Screen title={t('المراجعة', 'Review')} right={<IconBtn n="albums-outline" label={t('كل البطاقات', 'All cards')} onPress={() => router.push('/cards')} />}>
      <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 22 }}>
        <Icon n={n ? 'albums' : 'checkmark-circle'} size={44} color={n ? c.accent : c.ok} />
        <T w="b" size={20} center>{n ? t(`${count(n, 'card')} مستنياك`, `${n} cards are ready`) : cards.length ? t('خلصت مراجعة النهاردة', 'Done for today') : t('لسه مفيش بطاقات', 'No cards yet')}</T>
        {!cards.length ? <T color={c.sub} center>{t('البطاقات بتتعمل لوحدها من مصطلحات وأوامر الدروس اللي تخلص قرايتها، ومن الأسئلة اللي تغلط فيها. وتقدر تضيف بتاعتك.', 'Cards are made from the terms and commands of lessons you finish reading, and from questions you miss. You can add your own.')}</T> : null}
        {n ? <Btn icon="play" title={t('ابدأ المراجعة', 'Start')} onPress={() => setSession([...due, ...fresh])} /> : <Btn kind="soft" icon="add" title={t('ضيف بطاقة', 'Add a card')} onPress={() => router.push('/cards')} />}
      </Card>
      {cards.length ? <Card>
        <Line a={t('ميعادها جه', 'Due')} b={due.length} /><Line a={t('جديدة النهاردة', 'New today')} b={fresh.length} />
        {waiting ? <Line a={t('جديدة للأيام الجاية', 'New, for later days')} b={waiting} /> : null}<Line a={t('راجعت النهاردة', 'Reviewed today')} b={doneToday} />
      </Card> : null}
      <Card style={{ backgroundColor: c.raised }}><T w="m">{t('المواعيد بتتحدد إزاي؟', 'How are dates chosen?')}</T><T size={14} color={c.sub}>{t('كل مرة تفتكر، المدة بتطول: يوم، 3 أيام، أسبوع، أسبوعين، شهر. لو نسيت، البطاقة بترجع بكرة من الأول.', 'Each time you remember, the gap grows: a day, 3 days, a week, two weeks, a month. If you forget, it starts over tomorrow.')}</T></Card>
    </Screen>);
}
export const kindLabel = (k: CardItem['kind'], t: (a: string, e: string) => string) => ({ term: t('مصطلح', 'Term'), command: t('إيه الأمر؟', 'Which command?'), question: t('سؤال غلطت فيه', 'A question you missed'), own: t('بطاقتك', 'Your card') })[k];

function Session({ list, close }: { list: CardItem[]; close: () => void }) {
  const { t, theme: { c }, snap, act } = useStore();
  useStudyTimer();
  // A forgotten card comes once more at the end; the dates are saved from the first answer only.
  const [line, setLine] = useState(list);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const first = useRef(new Map<string, Grade>());
  const { today } = useCards();
  const card = line[i];
  if (!card) {
    const g = [...first.current.values()], ok = g.filter((x) => x !== 'again').length;
    return (
      <Screen title={t('خلصت المراجعة', 'Review finished')} back={false}>
        <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 24 }}><Icon n="checkmark-circle" size={48} color={c.ok} /><T w="b" size={20} center>{t(`افتكرت ${ok} من ${g.length}`, `You remembered ${ok} of ${g.length}`)}</T><T color={c.sub} center>{ok < g.length ? t('اللي نسيته هيرجعلك بكرة.', 'The ones you forgot come back tomorrow.') : t('المرة الجاية بعد مدة أطول.', 'Next time after a longer gap.')}</T><Btn title={t('تمام', 'Done')} onPress={close} /></Card>
      </Screen>);
  }
  const st = snap.cardState.get(card.id), hard = !!st?.hard, repeat = first.current.has(card.id);
  const answer = async (g: Grade) => {
    setBusy(true);
    const ok = repeat || await act((r) => r.reviewCard(card.id, schedule(st, g, today)));
    setBusy(false);
    if (!ok) return;
    if (!repeat) { first.current.set(card.id, g); if (g === 'again') setLine((x) => [...x, card]); }
    setOpen(false); setI(i + 1);
  };
  const days = (g: Grade) => { const n = schedule(st, g, today); const d = [1, 3, 7, 14, 30, 60, 120][n.step]; return d === 1 ? t('بكرة', '1 day') : t(count(d, 'day'), `${d} days`); };
  const G = ({ g, name, kind }: { g: Grade; name: string; kind: 'bad' | 'soft' | 'main' }) => <View style={{ flex: 1 }}><Btn small disabled={busy} kind={kind} title={name} onPress={() => void answer(g)} />{repeat ? null : <T size={11} color={c.sub} center>{days(g)}</T>}</View>;
  const l = card.lessonId ? lessonById.get(card.lessonId) : undefined;
  return (
    <Screen title={t('مراجعة', 'Review')}>
      <Row><View style={{ flex: 1 }}><Bar value={i / line.length} /></View><T size={13} w="b">{i + 1} / {line.length}</T></Row>
      <Card style={{ minHeight: 220, justifyContent: 'center', gap: 14 }}>
        <Row><T size={13} w="m" color={c.accent} style={{ flex: 1 }}>{kindLabel(card.kind, t)}</T><IconBtn size={20} n={hard ? 'flag' : 'flag-outline'} color={hard ? c.warn : c.sub} label={hard ? t('شيلها من الصعبة', 'Not hard') : t('علّمها صعبة', 'Mark as hard')} onPress={() => void act((r) => r.setCardHard(card.id, !hard))} /></Row>
        {card.kind === 'term' ? <T w="b" size={24} center>{card.front}</T> : <Rich md={card.front} size={18} />}
        {card.code ? <CodeBlock code={card.code} where="Code" /> : null}
        {open ? <View style={{ gap: 10, borderTopWidth: 1, borderColor: c.line, paddingTop: 14 }}>{card.kind === 'command' ? <CodeBlock code={card.back} /> : <Rich md={card.back} size={17} />}{card.note ? <Rich md={card.note} size={15} color={c.sub} /> : null}{l ? <Btn small kind="plain" title={t(`من درس: ${l.title}`, `From: ${l.en}`)} onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: l.id, part: 'read' } })} /> : null}</View> : null}
      </Card>
      {open ? (repeat ? <Row><G g="again" name={t('لسه ناسي', 'Still no')} kind="bad" /><G g="good" name={t('افتكرت', 'Got it')} kind="main" /></Row>
        : <Row style={{ gap: 6, alignItems: 'flex-start' }}><G g="again" name={t('نسيت', 'Forgot')} kind="bad" /><G g="hard" name={t('بصعوبة', 'Hard')} kind="soft" /><G g="good" name={t('فاكر', 'Good')} kind="main" /><G g="easy" name={t('سهلة', 'Easy')} kind="soft" /></Row>)
        : <Btn title={t('وريني الإجابة', 'Show the answer')} onPress={() => setOpen(true)} />}
    </Screen>);
}
