import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { rowId, stageById } from '../../../content';
import type { Lesson, Project, Stage } from '../../../content/types';
import { rightAnswerText } from '../../../domain/quiz';
import { check, titleOf, type Kind } from '../../../state/content';
import { PreviewStore, useStore } from '../../../state/store';
import { Btn, Card, CodeBlock, Empty, H, Icon, Rich, Row, Screen, T } from '../../../ui/kit';
import { LabTab } from '../../../ui/lesson/LabTab';
import { ReadTab } from '../../../ui/lesson/ReadTab';
import { publish } from '../../../ui/contentActions';

export default function Review() {
  const q = useLocalSearchParams<{ kind: Kind; id: string }>();
  const { t, theme: { c }, snap, act, say } = useStore();
  const row = snap.userContent.find((r) => r.id === rowId(q.kind, q.id, true));
  const got = useMemo(() => { try { const data = JSON.parse(row!.json) as Record<string, unknown>; return { data, ...check(q.kind, q.id, data) }; } catch { return null; } }, [row, q.kind, q.id]);
  if (!got) return <Screen title={t('المراجعة', 'Review')}><Empty icon="checkmark-done" title={t('مفيش مسودة هنا', 'No draft here')} body={t('ممكن تكون اتنشرت خلاص.', 'It may be published already.')} /><Btn small kind="soft" title={t('إدارة المحتوى', 'Manage content')} onPress={() => router.replace('/content')} /></Screen>;
  const { item, problems, data } = got, stop = problems.some((p) => p.stop);
  const edit = () => router.replace({ pathname: q.kind === 'lesson' ? '/content/lesson/[id]' : q.kind === 'stage' ? '/content/stage/[id]' : '/content/project/[id]', params: { id: q.id } });
  const open = () => router.replace({ pathname: q.kind === 'lesson' ? '/lesson/[id]' : q.kind === 'stage' ? '/content/stage/[id]' : '/project/[id]', params: { id: q.id } });
  return (
    <Screen title={t(`مراجعة: ${titleOf(q.kind, data) || 'من غير عنوان'}`, `Review: ${titleOf(q.kind, data) || 'untitled'}`)}>
      <Card style={{ borderColor: stop ? c.bad : problems.length ? c.warn : c.ok }}>
        {problems.length ? problems.map((p) => <Row key={p.ar} style={{ alignItems: 'flex-start' }}><Icon n={p.stop ? 'close-circle' : 'alert-circle'} size={20} color={p.stop ? c.bad : c.warn} /><T size={14} style={{ flex: 1 }}>{t(p.ar, p.en)}</T></Row>) : <Row><Icon n="checkmark-circle" color={c.ok} /><T w="m" style={{ flex: 1 }}>{t('مفيش حاجة ناقصة. اقراه مرة وانشره.', 'Nothing is missing. Read it once and publish.')}</T></Row>}
        <Btn icon="checkmark-done" disabled={stop} title={t('انشره', 'Publish')} onPress={async () => { if (await publish(act, q.kind, q.id, data)) { say(t('اتنشر', 'Published')); open(); } }} />
        <Btn small kind="soft" icon="create" title={t('كمل تعديل', 'Keep editing')} onPress={edit} />
      </Card>
      <H icon="eye">{t('هيظهر كده', 'How it will look')}</H>
      <PreviewStore>{q.kind === 'lesson' ? <LessonView l={item as Lesson} /> : q.kind === 'project' ? <ProjectView p={item as Project} /> : <Card><T w="b" size={17}>{t((item as Stage).ar, (item as Stage).en)}</T><T ar>{(item as Stage).desc}</T>{(item as Stage).courses.map((x) => <T key={x.id} size={14}>{t(x.ar, x.en)}</T>)}</Card>}</PreviewStore>
    </Screen>);
}
function LessonView({ l }: { l: Lesson }) {
  const { t, theme: { c } } = useStore(), st = stageById.get(l.stage);
  return <View pointerEvents="none" style={{ gap: 12 }}>
    <T w="b" size={20}>{t(l.title, l.en)}</T>{st ? <T size={13} color={c.sub}>{t(st.ar, st.en)}</T> : null}
    <ReadTab l={l} />
    {l.videos.length ? <Card><T w="b">{t('الفيديوهات', 'Videos')}</T>{l.videos.map((v) => <T key={v.id} size={14}>{v.title}{v.channel ? ` · ${v.channel}` : ''}</T>)}</Card> : null}
    {l.lab.steps.length ? <><H icon="flask">Lab</H><LabTab l={l} /></> : null}
    {l.quiz.length ? <><H icon="help-circle">{t('الأسئلة وإجاباتها', 'Questions and answers')}</H>{l.quiz.map((q, i) => <Card key={q.id}><Rich md={`${i + 1}. ${q.q}`} size={15} />{q.code ? <CodeBlock code={q.code} /> : null}<T size={14} color={c.ok} ar>{rightAnswerText(q)}</T>{q.explain ? <Rich md={q.explain} size={14} color={c.sub} /> : null}</Card>)}</> : null}
  </View>;
}
function ProjectView({ p }: { p: Project }) {
  const { t } = useStore();
  return <Card><T w="b" size={18}>{t(p.title, p.en)}</T>{p.desc ? <Rich md={p.desc} /> : null}{p.goal ? <Rich md={`**الهدف:** ${p.goal}`} size={15} /> : null}{p.steps.map((s, i) => <View key={i} style={{ gap: 6 }}><Rich md={`${i + 1}. ${s.do}`} size={15} />{s.cmd ? <CodeBlock code={s.cmd} /> : null}</View>)}<T w="b">{t('التقييم', 'Assessment')}</T>{p.rubric.map((x) => <Rich key={x} md={`- ${x}`} size={14} />)}</Card>;
}
