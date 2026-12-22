import { count } from '../ui/count';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { lessons, lessonsOf, placement as areas, stageById, stages } from '../content';
import { hoursLeft } from '../domain/progress';
import { areaFinished, areaResult, type AreaResult } from '../domain/placement';
import { isRight, type Answer } from '../domain/quiz';
import { nextLesson } from '../domain/unlock';
import { etaText } from '../state/derived';
import { useStudyTimer } from '../state/study';
import { useStore } from '../state/store';
import { Bar, Btn, Card, Chip, H, Icon, Row, Screen, T } from '../ui/kit';
import { QuestionView } from '../ui/QuestionView';

const levelText = { known: ['عارفه', 'Known'], partial: ['عارف جزء منه', 'Partly known'], new: ['لسه هتتعلمه', 'To learn'] } as const;
export default function Placement() {
  const { t, act, theme: { c }, placement, snap } = useStore();
  useStudyTimer();
  const has = Object.keys(placement).length > 0;
  const [mode, setMode] = useState<'intro' | 'run' | 'report'>(has ? 'report' : 'intro');
  const [a, setA] = useState(0);
  const [marks, setMarks] = useState<{ id: string; ok: boolean }[][]>(() => areas.map(() => []));
  const [ans, setAns] = useState<Answer>();
  const [busy, setBusy] = useState(false);
  const title = t('تحديد المستوى', 'Placement test');
  if (mode === 'report') return <Report again={() => { setA(0); setMarks(areas.map(() => [])); setAns(undefined); setMode('intro'); }} />;
  if (mode === 'intro') return (
    <Screen title={title}>
      <Card><T w="b" size={18}>{t('11 مجال، 3 أسئلة في كل مجال', '11 areas, 3 questions each')}</T>
        <T>{t('لو مش عارف إجابة اختار "مش عارف" وما تخمنش، التخمين هيوديك لدرس أصعب من مستواك. لو غلطت في سؤالين من مجال بننقل على المجال اللي بعده.', 'If you do not know, choose that instead of guessing. After two misses in an area the test moves on.')}</T>
        <T color={c.sub}>{t('ولا درس هيتشال بسبب النتيجة. كل الدروس بتفضل موجودة تراجعها وقت ما تحب.', 'No lesson is removed because of the result.')}</T></Card>
      <Btn icon="play" title={t('ابدأ', 'Start')} onPress={() => setMode('run')} />
      {has || snap.attempts.some((x) => x.kind === 'placement') ? <Btn kind="plain" title={t('شوف آخر تقرير', 'See the last report')} onPress={() => setMode('report')} /> : null}
    </Screen>);
  const area = areas[a], k = marks[a].length, q = area.questions[k];
  const next = async () => {
    const m = marks.map((x, i) => (i === a ? [...x, { id: q.id, ok: isRight(q, ans) }] : x));
    if (!areaFinished(area, m[a].map((x) => x.ok))) { setMarks(m); setAns(undefined); return; }
    if (a + 1 < areas.length) { setMarks(m); setAns(undefined); setA(a + 1); return; }
    setBusy(true);
    const result: Record<string, AreaResult> = Object.fromEntries(areas.map((x, i) => [x.id, areaResult(x, m[i].map((y) => y.ok))]));
    const ok = await act(async (r) => {
      // Skipped questions are saved as not known, so the attempt is always out of the full test.
      await r.saveAttempt({ kind: 'placement', ref: 'placement', passMark: 100, results: areas.flatMap((x, i) => x.questions.map((y) => ({ id: y.id, ok: !!m[i].find((z) => z.id === y.id)?.ok }))) });
      await r.setSetting('placement', JSON.stringify(result));
    });
    setBusy(false);
    if (ok) setMode('report');
  };
  return (
    <Screen title={title}>
      <Row><View style={{ flex: 1 }}><Bar value={a / areas.length} /></View><T size={13} w="b">{t(area.ar, area.en)}</T></Row>
      <QuestionView key={q.id} q={q} value={ans} onChange={setAns} unsure />
      <Btn disabled={ans === undefined || busy} title={t('التالي', 'Next')} onPress={() => void next()} />
    </Screen>);
}

function Report({ again }: { again: () => void }) {
  const { t, theme: { c }, placement, ctx, prefs, snap, rules } = useStore();
  const rows = areas.map((x) => ({ x, r: placement[x.id] })).filter((y) => y.r);
  const by = (l: AreaResult['level']) => rows.filter((y) => y.r.level === l);
  const start = nextLesson(ctx, false);
  const known = new Set(by('known').map((y) => y.x.stage));
  const junior = stages.filter((s) => s.tier === 'junior' && !known.has(s.id));
  const quick = [...known].flatMap((s) => lessonsOf(s));
  const Group = ({ title, list, color, icon }: { title: string; list: typeof rows; color: string; icon: 'checkmark-circle' | 'contrast' | 'school' }) => (list.length ? <Card><Row><Icon n={icon} color={color} /><T w="b" style={{ flex: 1 }}>{title}</T></Row><Row style={{ flexWrap: 'wrap', gap: 6 }}>{list.map(({ x, r }) => <Chip key={x.id} title={`${t(x.ar, x.en)} ${r.right}/${r.total}`} />)}</Row></Card> : null);
  return (
    <Screen title={t('تقرير مستواك', 'Your level report')}>
      <Card><T w="b" size={18}>{by('known').length ? t(`عارف ${by('known').length} من ${rows.length} مجال كويس`, `You know ${by('known').length} of ${rows.length} areas well`) : t('هنبدأ من الأساس، ودي أحسن بداية', 'We start from the basics')}</T>
        <T color={c.sub}>{t('التقرير مبني على 3 أسئلة بس في كل مجال، فهو نقطة بداية مش حكم نهائي.', 'Based on only 3 questions per area: a starting point, not a verdict.')}</T></Card>
      <Group title={t('نقاط قوتك', 'Strengths')} list={by('known')} color={c.ok} icon="checkmark-circle" />
      <Group title={t('عارف جزء ومحتاج تكمل', 'Partly known')} list={by('partial')} color={c.warn} icon="contrast" />
      <Group title={t('محتاج تتعلمه', 'To learn')} list={by('new')} color={c.accent} icon="school" />
      {start ? <><H icon="flag">{t('ابدأ من هنا', 'Start here')}</H><Card><T size={13} color={c.sub}>{t(stageById.get(start.stage)!.ar, stageById.get(start.stage)!.en)}</T><T w="b" size={18}>{t(start.title, start.en)}</T><Btn icon="play" title={t('افتح الدرس', 'Open the lesson')} onPress={() => router.replace({ pathname: '/lesson/[id]', params: { id: start.id } })} /></Card></> : null}
      {quick.length ? <Card><T w="b">{t('مفتوحة لك تراجعها بسرعة', 'Open for a quick review')}</T><T color={c.sub}>{quick.map((l) => t(l.title, l.en)).join(t('، ', ', '))}</T></Card> : null}
      <Card><Row><T style={{ flex: 1 }}>{t('الوقت المتوقع لـ Junior DevOps', 'Estimated time to Junior DevOps')}</T><T w="b">{etaText(hoursLeft(junior, lessons, snap.progress, rules), prefs.dailyMinutes, t)}</T></Row>
        <T size={13} color={c.sub}>{t(`تقدير على أساس ${count(prefs.dailyMinutes, 'minute')} في اليوم، ومن غير المجالات اللي أنت عارفها.`, `An estimate at ${prefs.dailyMinutes} minutes a day, without the areas you know.`)}</T></Card>
      <Btn kind="soft" icon="refresh" title={t('أعد الاختبار', 'Take it again')} onPress={again} />
    </Screen>);
}
