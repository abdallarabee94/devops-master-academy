import { count } from '../ui/count';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { lessonById } from '../content';
import { fold } from '../content/search';
import type { CardItem } from '../domain/cards';
import { daysBetween } from '../domain/dates';
import { useCards } from '../state/learn';
import { useStore } from '../state/store';
import { confirm } from '../ui/confirm';
import { Btn, Card, Chip, CodeBlock, Empty, IconBtn, Rich, Row, Screen, T } from '../ui/kit';
import { useInputStyle } from '../ui/lesson/NotesTab';
import { kindLabel } from './review';

type F = 'all' | 'own' | 'hard' | 'question' | 'weak';
export default function Cards() {
  const { t, theme: { c }, snap, act } = useStore();
  const st = useInputStyle();
  const { cards, today } = useCards();
  const [f, setF] = useState<F>('all');
  const [q, setQ] = useState('');
  const [form, setForm] = useState<{ id: number | null; front: string; back: string } | null>(null);
  const [max, setMax] = useState(40);
  const list = useMemo(() => cards.filter((x) => (f === 'all' || (f === 'own' && x.kind === 'own') || (f === 'question' && x.kind === 'question') || (f === 'hard' && snap.cardState.get(x.id)?.hard) || (f === 'weak' && (snap.cardState.get(x.id)?.lapses ?? 0) > 0)) && (!q.trim() || fold(`${x.front} ${x.back}`).includes(fold(q.trim())))), [cards, f, q, snap.cardState]);
  const when = (x: CardItem) => {
    const s = snap.cardState.get(x.id);
    if (!s?.due || !s.seen) return t('جديدة', 'New');
    const n = daysBetween(today, s.due);
    return n <= 0 ? t('ميعادها جه', 'Due') : n === 1 ? t('بكرة', 'Tomorrow') : t(`بعد ${count(n, 'day')}`, `in ${n} days`);
  };
  const save = async () => { if (form && await act((r) => (form.id === null ? r.addCard(null, form.front.trim(), form.back.trim()) : r.updateCard(form.id, form.front.trim(), form.back.trim())))) setForm(null); };
  const names: [F, string][] = [['all', t('الكل', 'All')], ['own', t('بتاعتي', 'Mine')], ['hard', t('الصعبة', 'Hard')], ['question', t('من غلطاتي', 'From mistakes')], ['weak', t('نسيتها قبل كده', 'Forgotten before')]];
  return (
    <Screen title={t('البطاقات', 'Cards')} right={<IconBtn n="add" color={c.accent} label={t('بطاقة جديدة', 'New card')} onPress={() => setForm({ id: null, front: '', back: '' })} />}>
      {form ? <Card><T w="b">{form.id === null ? t('بطاقة جديدة', 'New card') : t('تعديل البطاقة', 'Edit card')}</T>
        <TextInput accessibilityLabel={t('السؤال', 'Front')} multiline value={form.front} onChangeText={(x) => setForm({ ...form, front: x })} placeholder={t('السؤال أو المصطلح', 'Question or term')} placeholderTextColor={c.sub} style={st} />
        <TextInput accessibilityLabel={t('الإجابة', 'Back')} multiline value={form.back} onChangeText={(x) => setForm({ ...form, back: x })} placeholder={t('الإجابة', 'Answer')} placeholderTextColor={c.sub} style={[st, { minHeight: 80, textAlignVertical: 'top' }]} />
        <Row><View style={{ flex: 1 }}><Btn small title={t('احفظ', 'Save')} disabled={!form.front.trim() || !form.back.trim()} onPress={() => void save()} /></View><Btn small kind="plain" title={t('إلغاء', 'Cancel')} onPress={() => setForm(null)} /></Row></Card> : null}
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>{names.map(([k, n]) => <Chip key={k} title={n} on={f === k} onPress={() => { setF(k); setMax(40); }} />)}</Row>
      <TextInput accessibilityLabel={t('بحث في البطاقات', 'Search cards')} value={q} onChangeText={setQ} placeholder={t('بحث في البطاقات', 'Search cards')} placeholderTextColor={c.sub} style={st} />
      {!list.length ? <Empty icon="albums" title={t('مفيش بطاقات هنا', 'No cards here')} body={t('خلص قراية درس، أو ضيف بطاقة من علامة الزائد فوق.', 'Finish reading a lesson, or add one with the plus above.')} /> : <T size={13} color={c.sub}>{t(`${count(list.length, 'card')}`, `${list.length} cards`)}</T>}
      {list.slice(0, max).map((x) => { const hard = !!snap.cardState.get(x.id)?.hard, l = x.lessonId ? lessonById.get(x.lessonId) : undefined; return (
        <Card key={x.id}><Row><T size={12} color={c.sub} style={{ flex: 1 }}>{kindLabel(x.kind, t)} · {when(x)}</T>
          <IconBtn size={19} n={hard ? 'flag' : 'flag-outline'} color={hard ? c.warn : c.sub} label={t('صعبة', 'Hard')} onPress={() => void act((r) => r.setCardHard(x.id, !hard))} />
          {x.ownId !== undefined ? <><IconBtn size={19} n="create-outline" color={c.accent} label={t('عدّل', 'Edit')} onPress={() => setForm({ id: x.ownId!, front: x.front, back: x.back })} /><IconBtn size={19} n="trash-outline" color={c.bad} label={t('امسح', 'Delete')} onPress={async () => { if (await confirm(t('تمسح البطاقة؟', 'Delete this card?'), x.front, t('امسح', 'Delete'), t('لا', 'No'))) void act((r) => r.deleteCard(x.ownId!)); }} /></> : null}</Row>
          <Rich md={x.front} size={15} />{x.kind === 'command' ? <CodeBlock code={x.back} /> : <Rich md={x.back} size={14} color={c.sub} />}{l ? <T size={12} color={c.sub}>{t(l.title, l.en)}</T> : null}</Card>); })}
      {list.length > max ? <Btn small kind="soft" title={t('وريني أكتر', 'Show more')} onPress={() => setMax(max + 40)} /> : null}
    </Screen>);
}
