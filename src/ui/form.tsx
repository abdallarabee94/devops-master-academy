import { useState } from 'react';
import { TextInput, View, Pressable } from 'react-native';
import type { Diagram } from '../content/types';
import { useStore } from '../state/store';
import { confirm } from './confirm';
import { Btn, Card, Chip, Icon, IconBtn, Row, T } from './kit';
import { useInputStyle } from './lesson/NotesTab';
import { font } from './theme';

export type Rec = Record<string, unknown>;
interface Base { k: string; ar: string; en: string; hint?: [string, string]; show?: (x: Rec) => boolean }
/** What a form asks for. The screens below are drawn from these lists, so a new field is one more line. */
export type Field = Base & (
  | { kind: 'line' | 'text' | 'code' | 'num' | 'lines' | 'diagram' }
  | { kind: 'pick'; options: [string | number | boolean, string, string][] }
  | { kind: 'many'; options: [string, string, string][] }
  | { kind: 'list'; item: Field[]; name: (x: Rec) => string; blank: () => Rec; one: [string, string] }
  | { kind: 'group'; item: Field[] });

const text = (x: unknown) => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '');
const rows = (x: unknown) => (Array.isArray(x) ? (x as Rec[]) : []);

function Input({ f, value, onChange }: { f: Field; value: unknown; onChange: (v: unknown) => void }) {
  const { t, theme } = useStore();
  const st = useInputStyle(), label = t(f.ar, f.en);
  const long = f.kind === 'text' || f.kind === 'code' || f.kind === 'lines';
  const v = f.kind === 'lines' ? (Array.isArray(value) ? value.join('\n') : text(value)) : text(value);
  return <TextInput accessibilityLabel={label} multiline={long} value={v} keyboardType={f.kind === 'num' ? 'numeric' : 'default'} autoCapitalize={f.kind === 'code' ? 'none' : undefined} autoCorrect={f.kind !== 'code'}
    onChangeText={(x) => onChange(f.kind === 'lines' ? x.split('\n') : f.kind === 'num' ? x.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/\D/g, '') : x)}
    style={[st, { paddingVertical: 10 }, long && { minHeight: f.kind === 'text' ? 96 : 72, textAlignVertical: 'top' }, f.kind === 'code' && { textAlign: 'left', fontFamily: font.mono, fontSize: theme.f(14), lineHeight: theme.f(23) }]} />;
}

const show = (d?: Diagram) => (!d ? '' : d.type === 'tree' ? d.text : d.type === 'table' ? [d.head, ...d.rows].map((r) => r.join(' | ')).join('\n') : d.items.map((i) => (i.s ? `${i.t} | ${i.s}` : i.t)).join('\n'));
function read(type: Diagram['type'], s: string, title?: string): Diagram {
  const cells = s.split('\n').map((l) => l.split('|').map((x) => x.trim()));
  if (type === 'tree') return { type, title, text: s };
  if (type === 'table') { const [head = [], ...body] = cells; return { type, title, head, rows: body.filter((r) => r.some(Boolean)).map((r) => head.map((_, i) => r[i] ?? '')) }; }
  return { type, title, items: cells.filter((c) => c[0]).map(([a, ...b]) => ({ t: a, ...(b.join(' ') ? { s: b.join(' ') } : {}) })) };
}
/** A drawing is typed as lines, so it can be written on a phone. */
function DiagramInput({ value, onChange }: { value?: Diagram; onChange: (d: Diagram | undefined) => void }) {
  const { t, theme: { c } } = useStore();
  const st = useInputStyle();
  const [s, setS] = useState(() => show(value));
  const type = value?.type;
  const set = (k: Diagram['type'], x: string, title = value?.title) => { setS(x); onChange(read(k, x, title)); };
  return <View style={{ gap: 8 }}>
    <Row style={{ flexWrap: 'wrap', gap: 6 }}><Chip title={t('من غير رسم', 'None')} on={!type} onPress={() => onChange(undefined)} />
      {([['flow', t('خطوات', 'Steps')], ['layers', t('طبقات', 'Layers')], ['table', t('جدول', 'Table')], ['tree', t('شجرة', 'Tree')]] as const).map(([k, n]) => <Chip key={k} title={n} on={type === k} onPress={() => set(k, s)} />)}</Row>
    {type ? <><TextInput accessibilityLabel={t('عنوان الرسم', 'Drawing title')} value={value?.title ?? ''} onChangeText={(x) => set(type, s, x)} placeholder={t('عنوان الرسم', 'Drawing title')} placeholderTextColor={c.sub} style={[st, { paddingVertical: 10 }]} />
      <TextInput accessibilityLabel={t('سطور الرسم', 'Drawing lines')} multiline value={s} onChangeText={(x) => set(type, x)} style={[st, { minHeight: 90, textAlignVertical: 'top' }]} />
      <T size={12} color={c.sub}>{type === 'table' ? t('أول سطر العناوين. بين كل خانة والتانية علامة |', 'First line holds the headings. Put | between cells.') : type === 'tree' ? t('اكتبها زي ما عايزها تظهر.', 'Shown as you type it.') : t('سطر لكل خطوة: العنوان | الشرح', 'One line for each: title | detail')}</T></> : null}
  </View>;
}

function ListInput({ f, value, onChange }: { f: Extract<Field, { kind: 'list' }>; value: unknown; onChange: (v: unknown) => void }) {
  const { t, theme: { c } } = useStore();
  const list = rows(value), [open, setOpen] = useState<number | null>(null);
  const move = (i: number, d: number) => { const n = [...list]; [n[i], n[i + d]] = [n[i + d], n[i]]; onChange(n); setOpen(null); };
  return <View style={{ gap: 8 }}>
    {list.map((x, i) => { const on = open === i, name = f.name(x).split('\n')[0].slice(0, 90) || t('لسه فاضي', 'Empty'); return (
      <View key={i} style={{ borderWidth: 1, borderColor: on ? c.accent : c.line, borderRadius: 14, padding: 8, gap: 8 }}>
        <Row style={{ gap: 4 }}><View style={{ flex: 1 }}><Btn small kind="plain" title={`${i + 1}. ${name}`} onPress={() => setOpen(on ? null : i)} /></View>
          {i > 0 ? <IconBtn n="arrow-up" size={18} color={c.sub} label={t(`طلّع رقم ${i + 1}`, `Move ${i + 1} up`)} onPress={() => move(i, -1)} /> : null}
          <IconBtn n="trash-outline" size={18} color={c.bad} label={t(`امسح رقم ${i + 1}`, `Delete ${i + 1}`)} onPress={async () => { if (!f.name(x) || await confirm(t('تمسح ده؟', 'Delete this?'), name, t('امسح', 'Delete'), t('لا', 'No'))) { onChange(list.filter((_, k) => k !== i)); setOpen(null); } }} /></Row>
        {on ? <Form fields={f.item} value={x} onChange={(v) => onChange(list.map((y, k) => (k === i ? v : y)))} /> : null}
      </View>); })}
    <Btn small kind="soft" icon="add" title={t(`ضيف ${f.one[0]}`, `Add ${f.one[1]}`)} onPress={() => { onChange([...list, f.blank()]); setOpen(list.length); }} />
  </View>;
}
export function Form({ fields, value, onChange }: { fields: Field[]; value: Rec; onChange: (v: Rec) => void }) {
  const { t, theme: { c } } = useStore();
  const set = (k: string) => (v: unknown) => onChange({ ...value, [k]: v });
  return <View style={{ gap: 14 }}>{fields.filter((f) => !f.show || f.show(value)).map((f) => (
    <View key={f.k} style={{ gap: 6 }}>
      <T w="m" size={14}>{t(f.ar, f.en)}</T>
      {f.kind === 'pick' ? <Row style={{ flexWrap: 'wrap', gap: 6 }}>{f.options.map(([k, a, e]) => <Chip key={String(k)} title={t(a, e)} on={value[f.k] === k} onPress={() => set(f.k)(k)} />)}</Row>
        : f.kind === 'many' ? <Row style={{ flexWrap: 'wrap', gap: 6 }}>{f.options.map(([k, a, e]) => { const l = Array.isArray(value[f.k]) ? (value[f.k] as string[]) : [], on = l.includes(k); return <Chip key={k} title={t(a, e)} on={on} onPress={() => set(f.k)(on ? l.filter((y) => y !== k) : [...l, k])} />; })}</Row>
          : f.kind === 'list' ? <ListInput f={f} value={value[f.k]} onChange={set(f.k)} />
            : f.kind === 'group' ? <Form fields={f.item} value={(value[f.k] ?? {}) as Rec} onChange={set(f.k)} />
              : f.kind === 'diagram' ? <DiagramInput value={value[f.k] as Diagram | undefined} onChange={set(f.k)} />
                : <Input f={f} value={value[f.k]} onChange={set(f.k)} />}
      {f.hint ? <T size={12} color={c.sub}>{t(f.hint[0], f.hint[1])}</T> : null}
    </View>))}</View>;
}
/** One part of a long form, closed until it is needed. */
export function Fold({ title, note, open: first, children }: { title: string; note?: string; open?: boolean; children: React.ReactNode }) {
  const { theme: { c } } = useStore();
  const [open, setOpen] = useState(!!first);
  return <Card><Pressable accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={{ minHeight: 32, justifyContent: 'center' }}><Row><T w="b" style={{ flex: 1 }}>{title}</T>{note && !open ? <T size={13} color={c.sub}>{note}</T> : null}<Icon n={open ? 'chevron-up' : 'chevron-down'} size={20} color={c.accent} /></Row></Pressable>{open ? children : null}</Card>;
}
