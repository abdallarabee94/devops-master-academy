import { useMemo } from 'react';
import { dirAttr, dirStyle } from './dir';
import { Pressable, TextInput, View } from 'react-native';
import type { Question } from '../content/types';
import { shuffle, type Answer } from '../domain/quiz';
import { useStore } from '../state/store';
import { CodeBlock, Icon, Rich, T } from './kit';
import { useInputStyle } from './lesson/NotesTab';
import { font } from './theme';

const kindName: Record<Question['kind'], string> = { mcq: 'اختار الإجابة', code: 'افهم الكود', bug: 'طلع الغلط', scenario: 'موقف عملي', tf: 'صح ولا غلط', fill: 'كمل', command: 'اكتب الأمر', order: 'رتب الخطوات' };

export function QuestionView({ q, value, onChange, unsure }: { q: Question; value: Answer; onChange: (a: Answer) => void; unsure?: boolean }) {
  const { theme, t } = useStore();
  const c = theme.c;
  const input = useInputStyle();
  // Shuffled once per question, so options don't jump while the learner thinks.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const opts = useMemo(() => ('options' in q ? shuffle(q.options) : q.kind === 'order' ? shuffle(q.items) : []), [q.id]);
  const Opt = ({ text, on, onPress }: { text: string; on: boolean; onPress: () => void }) => (
    <Pressable accessibilityRole="radio" aria-checked={on} onPress={onPress} {...dirAttr('rtl')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, borderRadius: 14, borderWidth: 1.5, borderColor: on ? c.accent : c.line, backgroundColor: on ? c.soft : c.card, paddingHorizontal: 14, paddingVertical: 8, ...dirStyle('rtl') }}>
      <Icon n={on ? 'radio-button-on' : 'radio-button-off'} size={20} color={on ? c.accent : c.sub} /><View style={{ flex: 1 }}><Rich md={text} /></View>
    </Pressable>);
  const seq = Array.isArray(value) ? value : [];
  return (
    <View style={{ gap: 12 }}>
      <T size={13} w="m" color={c.accent} ar>{kindName[q.kind]}</T>
      <Rich md={q.q} size={18} />
      {q.code ? <CodeBlock code={q.code} where="Code" /> : null}
      {'options' in q ? opts.map((o) => <Opt key={o} text={o} on={value === o} onPress={() => onChange(o)} />) : null}
      {q.kind === 'tf' ? [true, false].map((b) => <Opt key={String(b)} text={b ? 'صح' : 'غلط'} on={value === b} onPress={() => onChange(b)} />) : null}
      {q.kind === 'fill' || q.kind === 'command' ? <TextInput accessibilityLabel={t('إجابتك', 'Your answer')} value={typeof value === 'string' ? value : ''} onChangeText={onChange} autoCapitalize="none" autoCorrect={false} spellCheck={false} placeholder={q.kind === 'command' ? '$' : t('اكتب إجابتك', 'Type your answer')} placeholderTextColor={c.sub} style={[input, q.kind === 'command' ? { fontFamily: font.mono, textAlign: 'left' } : null]} /> : null}
      {q.kind === 'order' ? <>
        <T size={13} color={c.sub} ar>دوس على الخطوات بالترتيب. دوسة تانية بتشيل الخطوة.</T>
        {opts.map((o) => { const i = seq.indexOf(o); return (
          <Pressable key={o} accessibilityRole="button" accessibilityLabel={i >= 0 ? `${o}، رقم ${i + 1}` : o} onPress={() => onChange(i >= 0 ? seq.filter((x) => x !== o) : [...seq, o])} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, borderRadius: 14, borderWidth: 1.5, borderColor: i >= 0 ? c.accent : c.line, backgroundColor: i >= 0 ? c.soft : c.card, paddingHorizontal: 14, paddingVertical: 8, direction: 'rtl' }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: i >= 0 ? c.accent : c.raised, alignItems: 'center', justifyContent: 'center' }}><T size={13} w="b" color={i >= 0 ? c.onAccent : c.sub} center>{i >= 0 ? i + 1 : ''}</T></View>
            <View style={{ flex: 1 }}><Rich md={o} /></View>
          </Pressable>); })}
      </> : null}
      {unsure ? <Opt text="مش عارف" on={value === '?'} onPress={() => onChange('?')} /> : null}
    </View>
  );
}
