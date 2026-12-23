import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput } from 'react-native';
import { rowId, stages } from '../../content';
import { aiRequest, unpack } from '../../content/author';
import { pickText } from '../../native/files';
import { prepare } from '../../state/content';
import { useStore } from '../../state/store';
import { Btn, Card, Chip, H, Row, Screen, T, useCopy } from '../../ui/kit';
import { useInputStyle } from '../../ui/lesson/NotesTab';

export default function Import() {
  const { t, theme: { c }, act, say } = useStore();
  const st = useInputStyle(), copy = useCopy();
  const [text, setText] = useState(''), [topic, setTopic] = useState(''), [stage, setStage] = useState(stages[0].id), [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const take = async (s: string) => {
    try {
      const items = unpack(s);
      if (!await act(async (r) => { for (const p of items) { const d = prepare(p); if (p.hidden) await r.saveContent(rowId(p.kind, d.id), p.kind, '{"hidden":true}'); else await r.saveContent(rowId(p.kind, d.id, true), p.kind, d.json); } })) return;
      setText(''); say(t(`دخل ${items.length} كمسودات. راجعهم وانشرهم`, `${items.length} added as drafts. Review and publish them`)); router.replace('/content');
    } catch (e) { say((e as Error).message === 'not-json' ? t('ده مش JSON كامل. اتأكد إنك نسخت الرد كله', 'That is not complete JSON. Check that you copied the whole answer') : (e as Error).message === 'nothing' ? t('مفيش دروس أو مشاريع في الملف ده', 'No lessons or projects in it') : String((e as Error).message)); }
  };
  return (
    <Screen title={t('استيراد محتوى', 'Import content')}>
      <Card><T w="b">{t('من ملف', 'From a file')}</T><T size={13} color={c.sub}>{t('ملف JSON صدّرته من التطبيق على جهاز تاني.', 'A JSON file exported from this app on another device.')}</T><Btn small kind="soft" icon="folder-open" title={t('اختار ملف', 'Choose a file')} onPress={async () => { try { const s = await pickText(); if (s !== null) await take(s); } catch (e) { say(String((e as Error).message)); } }} /></Card>
      <Card><T w="b">{t('من نص', 'From text')}</T><TextInput accessibilityLabel={t('الصق النص هنا', 'Paste the text here')} multiline value={text} onChangeText={setText} placeholder={t('الصق رد الـ AI أو محتوى الملف هنا', 'Paste the AI answer or the file here')} placeholderTextColor={c.sub} style={[st, { minHeight: 120, maxHeight: 260, textAlignVertical: 'top' }]} /><Btn small icon="download" disabled={!text.trim()} title={t('دخّله كمسودة', 'Add as a draft')} onPress={() => void take(text)} /></Card>
      <H icon="sparkles">{t('درس بمساعدة AI', 'A lesson with AI')}</H>
      <Card>
        <T size={14} color={c.sub}>{t('التطبيق نفسه مش متوصل بأي AI. هو بيجهز لك طلب مظبوط: انسخه في أي AI بتستخدمه، والصق الرد فوق. راجع الكلام قبل ما تنشره، لأن الـ AI ممكن يغلط.', 'This app is not connected to any AI. It writes a good request: paste it in the AI chat you use, then paste the answer above. Check it before you publish, because AI can be wrong.')}</T>
        <TextInput accessibilityLabel={t('موضوع الدرس', 'Lesson topic')} value={topic} onChangeText={setTopic} placeholder={t('موضوع الدرس، زي Podman', 'Topic, like Podman')} placeholderTextColor={c.sub} style={st} />
        <T w="m" size={14}>{t('المرحلة', 'Stage')}</T><Row style={{ flexWrap: 'wrap', gap: 6 }}>{stages.map((s) => <Chip key={s.id} title={t(s.ar, s.en)} on={stage === s.id} onPress={() => setStage(s.id)} />)}</Row>
        <T w="m" size={14}>{t('المستوى', 'Level')}</T><Row style={{ gap: 6 }}>{([['beginner', t('مبتدئ', 'Beginner')], ['intermediate', t('متوسط', 'Intermediate')], ['advanced', t('متقدم', 'Advanced')]] as const).map(([k, n]) => <Chip key={k} title={n} on={level === k} onPress={() => setLevel(k)} />)}</Row>
        <Btn small icon="copy" disabled={!topic.trim()} title={t('انسخ الطلب', 'Copy the request')} onPress={() => void copy(aiRequest({ topic: topic.trim(), stage: stages.find((s) => s.id === stage)!, level, questions: 8 }))} />
      </Card>
    </Screen>);
}
