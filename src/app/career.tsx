import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { career, interview, path, projectById } from '../content';
import { interviewLevel, marks, strength } from '../domain/interview';
import { readinessWeights as w } from '../domain/config';
import { showPct } from '../domain/progress';
import { readiness } from '../domain/readiness';
import { openLink } from '../native/links';
import { useAwards } from '../state/learn';
import { useStats } from '../state/derived';
import { useStore } from '../state/store';
import { Bar, Btn, Card, Chip, Empty, H, Icon, Ring, Row, Screen, T } from '../ui/kit';

export default function Career() {
  const { t, theme: { c }, snap, say, rtl } = useStore();
  const s = useStats(), certs = useAwards().certs.filter((x) => x.ready);
  const [lv, setLv] = useState(career[0].id);
  const all = useMemo(() => new Map(career.map((x) => [x.id, readiness({ ...x, projects: x.projects.filter((p) => projectById.has(p)) }, path.stages, path.lessons, snap)])), [snap]);
  const lvl = career.find((x) => x.id === lv)!, level = { ...lvl, projects: lvl.projects.filter((p) => projectById.has(p)) }, r = all.get(lv)!;
  const done = [...snap.projects.values()].filter((p) => p.done_at && projectById.has(p.project_id));
  const missing = [...r.skills].filter((k) => k.pct < 0.8).sort((a, b) => a.pct - b.pct);
  const word = r.total >= 0.8 ? t('جاهز تقدم. ركز على المقابلات.', 'Ready to apply. Work on interviews.') : r.total >= 0.55 ? t('قربت. تقدر تقدم على التدريب والوظايف الأولى وأنت بتكمل.', 'Close. You can try internships and entry roles while you finish.') : t('لسه بتبني الأساس. كمل الخطة.', 'Still building the base. Keep to the plan.');
  const iv = strength(interview, interviewLevel[lv], marks(snap.attempts));
  const ivWord = iv.asked ? t(`جاوبت كويس على ${iv.ok} من ${iv.of} سؤال مناسب للمستوى ده`, `${iv.ok} of ${iv.of} questions for this level answered well`) : t(`${iv.of} سؤال مناسب للمستوى ده، ولسه ما بدأتش`, `${iv.of} questions for this level, not started`);
  const Part = ({ a, v, x, sub }: { a: string; v: number; x: number; sub: string }) => <View style={{ gap: 4 }}><Row><T style={{ flex: 1 }}>{a}</T><T size={13} color={c.sub}>{sub}</T><T w="b" size={13}>{showPct(v)}%</T></Row><Bar value={v} h={6} /><T size={11} color={c.sub}>{t(`بتمثل ${x * 100}% من المؤشر`, `${x * 100}% of the score`)}</T></View>;
  return (
    <Screen title="Career & Portfolio">
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>{career.map((x) => <Chip key={x.id} title={`${x.id === 'junior' ? 'Junior' : x.id === 'mid' ? 'Mid-Level' : 'Senior'} ${showPct(all.get(x.id)!.total)}%`} on={lv === x.id} onPress={() => setLv(x.id)} />)}</Row>
      <Card><Row style={{ gap: 16 }}><Ring value={r.total} color={r.total >= 0.8 ? c.ok : c.accent} track={c.raised}><T w="b" size={22} center>{showPct(r.total)}%</T></Ring><View style={{ flex: 1 }}><T w="b" size={17}>{level.en}</T>{t(level.about, '') ? <T size={13} color={c.sub}>{level.about}</T> : null}</View></Row><T w="m">{word}</T></Card>
      <Card style={{ gap: 12 }}><T w="b">{t('محسوب من إيه؟', 'How it is counted')}</T>
        <Part a={t('المهارات: Labs ودرجات الاختبارات', 'Skills: labs and quiz scores')} v={r.skillsPct} x={w.skills} sub="" />
        <Part a={t('المشاريع', 'Projects')} v={r.projectsPct} x={w.projects} sub={`${r.projectsDone}/${level.projects.length}`} />
        <Part a={t('امتحانات المراحل', 'Stage exams')} v={r.examsPct} x={w.exams} sub={`${r.examsDone}/${r.examsOf}`} />
        <T size={12} color={c.sub}>{t('ده مقياس لتقدمك جوه التطبيق، مش ضمان للقبول في وظيفة. وقراية الدروس لوحدها مش بترفعه.', 'It measures progress in this app and does not promise a job. Reading alone does not raise it.')}</T></Card>
      <H icon="checkbox">{t('المهارات المطلوبة', 'Skills needed')}</H>
      <Card style={{ gap: 10 }}>{r.skills.map((k) => <View key={k.en} style={{ gap: 4 }}><Row><Icon n={k.pct >= 0.8 ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={k.pct >= 0.8 ? c.ok : c.sub} /><T size={14} style={{ flex: 1 }}>{t(k.ar, k.en)}</T><T size={13} color={c.sub}>{showPct(k.pct)}%</T></Row><Bar value={k.pct} h={5} color={k.pct >= 0.8 ? c.ok : undefined} /></View>)}
        {missing.length ? <T size={13} color={c.sub}>{t(`أكتر حاجة ناقصاك: ${missing[0].ar}.`, `Biggest gap: ${missing[0].en}.`)}</T> : null}</Card>
      <H icon="chatbubbles">{t('المقابلات', 'Interviews')}</H>
      <Card onPress={() => router.push('/interview')}><Row><Icon n="chatbubbles" color={c.accent} /><View style={{ flex: 1 }}><T w="b">{t('أسئلة ومقابلة تجريبية', 'Questions and mock interviews')}</T><T size={13} color={c.sub}>{ivWord}</T></View><Icon n={rtl ? 'chevron-back' : 'chevron-forward'} size={18} color={c.sub} /></Row></Card>
      <H icon="briefcase">{t('مشاريعك', 'Your projects')}</H>
      {done.length ? done.map((p) => { const x = projectById.get(p.project_id)!; return <Card key={p.project_id} onPress={() => router.push({ pathname: '/project/[id]', params: { id: x.id } })}><Row><Icon n="checkmark-circle" color={c.ok} /><View style={{ flex: 1 }}><T w="b">{t(x.title, x.en)}</T><T size={12} color={c.sub}>{x.tools.slice(0, 4).join(' · ')}</T></View><T w="b" color={c.ok}>{p.score}%</T></Row>{p.url ? <Btn small kind="soft" icon="logo-github" title={t('افتح اللينك', 'Open the link')} onPress={() => void openLink(p.url).catch(() => say(t('ما قدرتش أفتح اللينك', 'Could not open the link')))} /> : <T size={12} color={c.warn}>{t('ضيف لينك GitHub عشان المشروع يتشاف.', 'Add a GitHub link so people can see it.')}</T>}</Card>; }) : <Empty icon="briefcase" title={t('لسه مفيش مشاريع خلصت', 'No finished projects yet')} body={t('كل مشروع تخلصه بيظهر هنا بدرجته ولينكه.', 'Each finished project shows here with its score and link.')} />}
      <T w="m">{t(`المطلوب لمستوى ${level.en}`, `Asked for ${level.en}`)}</T>
      <Card>{level.projects.map((id) => { const x = projectById.get(id)!, ok = !!snap.projects.get(id)?.done_at; return <Row key={id}><Icon n={ok ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={ok ? c.ok : c.sub} /><T size={14} style={{ flex: 1 }} color={ok ? c.sub : c.text}>{t(x.title, x.en)}</T></Row>; })}<Btn small kind="soft" title={t('كل المشاريع', 'All projects')} onPress={() => router.push('/projects')} /></Card>
      <H icon="ribbon">{t('الشهادات والنتايج', 'Certificates and results')}</H>
      <Card><Row><T style={{ flex: 1 }} color={c.sub}>{t('شهادات إتمام', 'Completion certificates')}</T><T w="b">{certs.length}</T></Row><Row><T style={{ flex: 1 }} color={c.sub}>{t('متوسط درجاتك', 'Average score')}</T><T w="b">{s.avgScore === null ? '—' : `${Math.round(s.avgScore * 100)}%`}</T></Row><Btn small kind="plain" title={t('الإنجازات والشهادات', 'Achievements')} onPress={() => router.push('/achievements')} /></Card>
    </Screen>);
}
