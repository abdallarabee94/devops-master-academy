import { useRef, useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { lessonById, stageById, stages } from '../../content';
import type { Note } from '../../db/repo';
import { useStore } from '../../state/store';
import { confirm } from '../confirm';
import { Btn, Card, Chip, Empty, IconBtn, Rich, Row, T } from '../kit';
import { Files } from '../Files';
import { Photos } from '../Photos';
import { font } from '../theme';

export function useInputStyle() {
  const { theme, rtl } = useStore();
  return { fontFamily: font.r, fontSize: theme.f(16), lineHeight: theme.f(26), color: theme.c.text, backgroundColor: theme.c.raised, borderRadius: 14, padding: 14, textAlign: (rtl ? 'right' : 'left') as 'right' | 'left' };
}
/** A text box with two marks: important, and command. They go around the selected words. */
export function MarkInput({ value, onChangeText, ...rest }: TextInputProps & { value: string; onChangeText: (s: string) => void }) {
  const { t, theme: { c } } = useStore();
  const st = useInputStyle();
  const sel = useRef({ start: value.length, end: value.length });
  const mark = (m: 'b' | 'c') => {
    const { start, end } = sel.current, a = value.slice(0, start), x = value.slice(start, end), z = value.slice(end);
    const body = x || (m === 'b' ? t('مهم', 'important') : 'command');
    onChangeText(m === 'b' ? `${a}**${body.trim()}**${z}` : `${a}${a && !a.endsWith('\n') ? '\n' : ''}\`\`\`\n${body.trim()}\n\`\`\`${z.startsWith('\n') ? '' : '\n'}${z}`);
  };
  return <View style={{ gap: 6 }}>
    <TextInput {...rest} multiline value={value} onChangeText={onChangeText} onSelectionChange={(e) => { sel.current = e.nativeEvent.selection; }} placeholderTextColor={c.sub} style={[st, { minHeight: 100, textAlignVertical: 'top' }]} />
    <Row style={{ gap: 6 }}><Chip icon="star" title={t('علّمه مهم', 'Important')} onPress={() => mark('b')} /><Chip icon="terminal" title={t('خليه أمر', 'Command')} onPress={() => mark('c')} /></Row>
  </View>;
}
export function NotesTab({ lessonId }: { lessonId: string | null }) {
  const { t, act, snap } = useStore();
  const key = `draft:${lessonId ?? ''}`;
  // What is being typed is kept too, so closing the app in the middle loses nothing.
  const [text, setText] = useState(snap.settings[key] ?? '');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const type = (x: string) => { setText(x); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => void act((r) => r.setSetting(key, x)), 900); };
  const [stage, setStage] = useState('all');
  const stageOf = (n: Note) => (n.lesson_id ? lessonById.get(n.lesson_id)?.stage : undefined) ?? 'none';
  const used = lessonId ? [] : stages.filter((s) => snap.notes.some((n) => stageOf(n) === s.id));
  const list = lessonId ? snap.notes.filter((n) => n.lesson_id === lessonId) : snap.notes.filter((n) => stage === 'all' || stageOf(n) === stage);
  return (
    <>
      <Card><MarkInput accessibilityLabel={t('ملاحظة جديدة', 'New note')} value={text} onChangeText={type} placeholder={t('اكتب ملاحظة، أمر مهم، أو سؤال عاوز ترجعله', 'Write a note, a command, or a question')} />
        <Btn small title={t('احفظ الملاحظة', 'Save note')} icon="save" disabled={!text.trim()} onPress={async () => { if (timer.current) clearTimeout(timer.current); if (await act(async (r) => { await r.addNote(lessonId, text.trim()); await r.setSetting(key, ''); })) setText(''); }} /></Card>
      {used.length > 1 ? <Row style={{ flexWrap: 'wrap', gap: 6 }}><Chip title={t('الكل', 'All')} on={stage === 'all'} onPress={() => setStage('all')} />{used.map((s) => <Chip key={s.id} title={t(s.ar, s.en)} on={stage === s.id} onPress={() => setStage(s.id)} />)}</Row> : null}
      {list.length ? list.map((n) => <NoteCard key={n.id} n={n} showLesson={!lessonId} />) : <Empty icon="document-text" title={t('لسه مفيش ملاحظات', 'No notes yet')} body={t('ملاحظاتك بتتحفظ على جهازك وبتلاقيها في البحث.', 'Notes are saved on your phone and show in search.')} />}
    </>
  );
}
export function NoteCard({ n, showLesson }: { n: Note; showLesson?: boolean }) {
  const { t, act, theme: { c } } = useStore();
  const [edit, setEdit] = useState<string | null>(null);
  const l = n.lesson_id ? lessonById.get(n.lesson_id) : undefined;
  return (
    <Card>
      {showLesson && l ? <T size={12} color={c.sub}>{t(stageById.get(l.stage)!.ar, stageById.get(l.stage)!.en)} · {t(l.title, l.en)}</T> : null}
      {edit === null ? <Rich md={n.body} lines size={15} /> : <MarkInput accessibilityLabel={t('تعديل الملاحظة', 'Edit note')} value={edit} onChangeText={setEdit} />}
      <Photos kind="note" refId={String(n.id)} />
      <Files kind="file:note" refId={String(n.id)} />
      <Row><T size={12} color={c.sub} style={{ flex: 1 }}>{new Date(n.updated_at).toLocaleDateString('en-GB')}</T>
        {edit === null ? <View style={{ flexDirection: 'row' }}><IconBtn size={20} n="create-outline" color={c.accent} label={t('عدّل', 'Edit')} onPress={() => setEdit(n.body)} /><IconBtn size={20} n="trash-outline" color={c.bad} label={t('امسح', 'Delete')} onPress={async () => { if (await confirm(t('تمسح الملاحظة؟', 'Delete this note?'), t('مش هترجع تاني.', 'This can not be undone.'), t('امسح', 'Delete'), t('لا', 'No'))) void act((r) => r.deleteNote(n.id)); }} /></View>
          : <Row><Btn small kind="plain" title={t('إلغاء', 'Cancel')} onPress={() => setEdit(null)} /><Btn small title={t('احفظ', 'Save')} disabled={!edit.trim()} onPress={async () => { if (await act((r) => r.updateNote(n.id, edit.trim()))) setEdit(null); }} /></Row>}
      </Row>
    </Card>
  );
}
