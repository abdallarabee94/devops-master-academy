import { router } from 'expo-router';
import { dirAttr } from '../ui/dir';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { fold, search, type Hit } from '../content/search';
import { useStore } from '../state/store';
import { Card, CodeBlock, Empty, H, Icon, Row, Screen, T, type IconName } from '../ui/kit';
import { NoteCard, useInputStyle } from '../ui/lesson/NotesTab';

export default function Search() {
  const { t, theme: { c }, snap, rtl } = useStore();
  const st = useInputStyle();
  const [q, setQ] = useState('');
  const hits = useMemo(() => search(q), [q]);
  const notes = q.trim() ? snap.notes.filter((n) => fold(n.body).includes(fold(q.trim()))) : [];
  const kinds: [Hit['kind'], string, IconName][] = [['lesson', t('دروس', 'Lessons'), 'book'], ['command', t('أوامر', 'Commands'), 'terminal'], ['term', t('مصطلحات', 'Terms'), 'text'], ['lab', 'Labs', 'flask'], ['project', t('مشاريع', 'Projects'), 'briefcase'], ['video', t('فيديوهات', 'Videos'), 'videocam'], ['interview', t('أسئلة مقابلات', 'Interview questions'), 'chatbubbles']];
  return (
    <Screen title={t('بحث', 'Search')}>
      <TextInput {...dirAttr(rtl ? 'rtl' : 'ltr')} autoFocus accessibilityLabel={t('بحث', 'Search')} value={q} onChangeText={setQ} autoCorrect={false} autoCapitalize="none" placeholder={t('مثلًا: chmod أو صلاحيات أو volume', 'e.g. chmod or volume')} placeholderTextColor={c.sub} style={st} />
      {q.trim() && !hits.length && !notes.length ? <Empty icon="search" title={t('مفيش نتايج', 'No results')} body={t('جرب كلمة تانية، أو المصطلح بالإنجليزي.', 'Try another word.')} /> : null}
      {kinds.map(([k, name, icon]) => { const list = hits.filter((h) => h.kind === k).slice(0, 12); return list.length ? <View key={k} style={{ gap: 10 }}><H icon={icon}>{name}</H>{list.map((h) => (
        <Card key={h.key} onPress={() => k === 'project' ? router.push({ pathname: '/project/[id]', params: { id: h.lessonId } }) : k === 'interview' ? router.push({ pathname: '/interview/[area]', params: { area: h.lessonId, q: h.key } }) : router.push({ pathname: '/lesson/[id]', params: { id: h.lessonId, part: k === 'lab' ? 'lab' : k === 'video' ? 'video' : 'read' } })}>
          {k === 'command' ? <CodeBlock code={h.cmd!.ex ?? h.cmd!.c} /> : <Row><T w="b" style={{ flex: 1 }}>{h.title}</T><Icon n={icon} size={17} color={c.sub} /></Row>}
          <T size={14} color={c.sub} numberOfLines={k === 'term' ? undefined : 3}>{h.sub}</T></Card>))}</View> : null; })}
      {notes.length ? <><H icon="document-text">{t('ملاحظاتي', 'My notes')}</H>{notes.map((n) => <NoteCard key={n.id} n={n} showLesson />)}</> : null}
    </Screen>);
}
