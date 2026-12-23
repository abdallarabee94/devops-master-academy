import { count } from '../../ui/count';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { projectById } from '../../content';
import { useStudyTimer } from '../../state/study';
import { useStore } from '../../state/store';
import { openLink } from '../../native/links';
import { Btn, Card, Chip, CodeBlock, Empty, H, Icon, IconBtn, Rich, Row, Screen, T } from '../../ui/kit';
import { useInputStyle } from '../../ui/lesson/NotesTab';
import { Files } from '../../ui/Files';
import { Photos } from '../../ui/Photos';
import { tierName } from '../projects';

/** Only a web address that can be opened later. */
export const cleanUrl = (s: string) => { const x = s.trim(); if (!x) return ''; const u = /^https?:\/\//i.test(x) ? x : `https://${x}`; try { const p = new URL(u); return p.hostname.includes('.') ? p.href : null; } catch { return null; } };

export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, theme: { c }, snap, act, say } = useStore();
  const st = useInputStyle();
  useStudyTimer();
  const p = projectById.get(id), row = snap.projects.get(id);
  const [url, setUrl] = useState(row?.url ?? '');
  const [notes, setNotes] = useState(row?.notes ?? '');
  const [ok, setOk] = useState<Set<number>>(new Set());
  if (!p) return <Screen title={t('المشروع', 'Project')}><Empty icon="help-circle" title={t('المشروع ده مش موجود', 'Project not found')} body={t('ارجع لقايمة المشاريع.', 'Go back to the list.')} /></Screen>;
  const steps = snap.projectSteps.get(p.id) ?? new Set<number>(), all = p.steps.every((_, i) => steps.has(i));
  const score = Math.round((100 * ok.size) / p.rubric.length);
  const save = async () => { const u = cleanUrl(url); if (u === null) { say(t('اللينك مش مظبوط', 'That link is not valid')); return false; } setUrl(u); return act((r) => r.saveProject(p.id, u, notes.trim())); };
  const Li = ({ xs }: { xs: string[] }) => <>{xs.map((x) => <Rich key={x} md={`- ${x}`} size={15} />)}</>;
  return (
    <Screen title={t(p.title, p.en)} right={<IconBtn n="create-outline" color={c.sub} label={t('عدّل المشروع', 'Edit this project')} onPress={() => router.push({ pathname: '/content/project/[id]', params: { id: p.id } })} />}>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}><Chip title={tierName(p.tier, t)} /><Chip icon="time-outline" title={t(`حوالي ${count(p.hours, 'hour')}`, `about ${p.hours} h`)} />{p.tools.map((x) => <Chip key={x} title={x} />)}</Row>
      {p.paid ? <Card style={{ backgroundColor: c.warnSoft, borderColor: c.warnSoft }}><Row><Icon n="cash" color={c.warn} /><T w="b" style={{ flex: 1 }}>{t('المشروع ده ممكن يكلف فلوس', 'This project can cost money')}</T></Row><T size={14}>{t('فيه خطوات على حساب Cloud بتاعك. اقرا خطوات الميزانية والمسح قبل ما تبدأ، وجرب محليًا الأول.', 'Some steps use your own cloud account. Read the budget and clean-up steps first, and try it locally.')}</T></Card> : null}
      <Card>{p.desc ? <Rich md={p.desc} /> : null}{p.goal ? <><T w="b">{t('الهدف', 'Goal')}</T><Rich md={p.goal} size={15} /></> : null}{p.needs.length ? <><T w="b">{t('محتاج إيه الأول', 'Before you start')}</T><Li xs={p.needs} /></> : null}</Card>
      <H icon="list">{t('خطوات التنفيذ', 'Steps')}</H>
      {p.steps.map((s, i) => { const on = steps.has(i); return <Card key={i} style={on ? { borderColor: c.ok } : undefined}><Rich md={`${i + 1}. ${s.do}`} />{s.cmd ? <CodeBlock code={s.cmd} where="Ubuntu" /> : null}
        <Pressable accessibilityRole="checkbox" aria-checked={on} onPress={() => void act((r) => r.setProjectStep(p.id, i, !on))} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44 }}><Icon n={on ? 'checkbox' : 'square-outline'} color={on ? c.ok : c.sub} /><T w="m" color={on ? c.ok : c.text}>{t('خلصت الخطوة', 'Step done')}</T></Pressable></Card>; })}
      {p.expect.length ? <Card><T w="b" color={c.ok}>{t('النتايج المتوقعة', 'Expected results')}</T><Li xs={p.expect} /></Card> : null}
      {p.mistakes.length ? <Card><T w="b">{t('أخطاء شائعة', 'Common mistakes')}</T>{p.mistakes.map((x) => <View key={x.m} style={{ gap: 4 }}><Rich md={`**الغلط:** ${x.m}`} size={15} /><Rich md={`**الصح:** ${x.fix}`} size={15} /></View>)}</Card> : null}
      <H icon="briefcase">{t('شغلك', 'Your work')}</H>
      <Card>
        <T size={13} color={c.sub}>{t(`اسم مقترح للـ Repository: ${p.repo}`, `Suggested repository name: ${p.repo}`)}</T>
        <TextInput accessibilityLabel={t('لينك GitHub', 'GitHub link')} value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="github.com/..." placeholderTextColor={c.sub} style={[st, { textAlign: 'left' }]} />
        <TextInput accessibilityLabel={t('ملاحظات المشروع', 'Project notes')} multiline value={notes} onChangeText={setNotes} placeholder={t('عملت إيه، وإيه القرار الصعب اللي أخدته؟ هتحتاجها في المقابلة.', 'What did you build, and what was the hard decision?')} placeholderTextColor={c.sub} style={[st, { minHeight: 90, textAlignVertical: 'top' }]} />
        <Row><View style={{ flex: 1 }}><Btn small icon="save" title={t('احفظ', 'Save')} disabled={url === (row?.url ?? '') && notes === (row?.notes ?? '')} onPress={async () => { if (await save()) say(t('اتحفظ', 'Saved')); }} /></View>{row?.url ? <Btn small kind="soft" icon="open-outline" title={t('افتح', 'Open')} onPress={() => void openLink(row.url).catch(() => say(t('ما قدرتش أفتح اللينك', 'Could not open the link')))} /> : null}</Row>
        <Photos kind="project" refId={p.id} />
        <Files kind="file:project" refId={p.id} />
      </Card>
      <H icon="ribbon">{t('التقييم', 'Assessment')}</H>
      {row?.done_at ? <Card style={{ borderColor: c.ok }}><Row><Icon n="checkmark-circle" color={c.ok} size={30} /><View style={{ flex: 1 }}><T w="b">{t(`المشروع في الـ Portfolio بتاعك: ${row.score}%`, `In your portfolio: ${row.score}%`)}</T><T size={13} color={c.sub}>{new Date(row.done_at).toLocaleDateString('en-GB')}</T></View></Row><Btn small kind="plain" title={t('افتحه تاني وعيد التقييم', 'Reopen and score again')} onPress={() => void act((r) => r.reopenProject(p.id))} /></Card>
        : <Card><T size={14} color={c.sub}>{t('قيّم نفسك بصراحة. النسبة دي بتدخل في حساب جاهزيتك للشغل.', 'Be honest. This score goes into your job readiness.')}</T>
          {p.rubric.map((x, i) => { const on = ok.has(i); return <Pressable key={x} accessibilityRole="checkbox" aria-checked={on} onPress={() => setOk((s) => { const n = new Set(s); if (on) n.delete(i); else n.add(i); return n; })} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44 }}><Icon n={on ? 'checkbox' : 'square-outline'} color={on ? c.ok : c.sub} /><View style={{ flex: 1 }}><Rich md={x} size={15} /></View></Pressable>; })}
          {!all ? <T size={13} color={c.sub}>{t('علّم على كل الخطوات الأول.', 'Tick every step first.')}</T> : null}
          <Btn icon="ribbon" disabled={!all || !ok.size} title={t(`خلصت المشروع (${score}%)`, `Finish the project (${score}%)`)} onPress={async () => { if (await save() && await act((r) => r.finishProject(p.id, score))) say(t('المشروع دخل الـ Portfolio', 'Added to your portfolio')); }} /></Card>}
    </Screen>);
}
