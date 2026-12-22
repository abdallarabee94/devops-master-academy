import { router, useLocalSearchParams } from 'expo-router';
import { dirAttr, dirStyle } from '../../../ui/dir';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { lessonById, lessons, lessonsOf, questionById, stageById } from '../../../content';
import type { Question } from '../../../content/types';
import { fullExamFrom, quizSize } from '../../../domain/config';
import { lessonDone, partDone, requiredParts } from '../../../domain/progress';
import { answered, buildQuiz, isRight, rightAnswerText, type Answer } from '../../../domain/quiz';
import { lessonLock } from '../../../domain/unlock';
import { partName } from '../../../state/derived';
import { useStudyTimer } from '../../../state/study';
import { useStore } from '../../../state/store';
import { DiagramView } from '../../../ui/diagram';
import { Bar, Btn, Card, Chip, CodeBlock, Empty, H, Icon, Rich, Ring, Row, Screen, T } from '../../../ui/kit';
import { QuestionView } from '../../../ui/QuestionView';

export default function QuizScreen() {
  const { kind, id } = useLocalSearchParams<{ kind: 'lesson' | 'stage' | 'full'; id: string }>();
  const { t, snap, ctx, rules, placement } = useStore();
  const [round, setRound] = useState(0);
  const l = kind === 'lesson' ? lessonById.get(id) : undefined;
  const st = kind === 'stage' ? stageById.get(id) : undefined;
  const full = kind === 'full';
  const own = st ? lessonsOf(st.id) : full ? lessons.filter((x) => lessonDone(x, snap.progress, rules)) : [];
  const bank = l ? l.quiz : own.flatMap((x) => x.quiz);
  const allowed = l ? lessonLock(l, ctx).open : full ? own.length >= fullExamFrom : own.length > 0 && (own.every((x) => lessonDone(x, snap.progress, rules)) || (!!st?.area && placement[st.area]?.level === 'known'));
  // The questions are fixed for the round, so saving answers doesn't change them under the learner.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const qs = useMemo(() => buildQuiz(bank, l ? quizSize.lesson : full ? quizSize.full : quizSize.stage, snap.qstats), [kind, id, round]);
  const title = l ? t(`اختبار: ${l.title}`, `Quiz: ${l.en}`) : st ? t(`امتحان: ${st.ar}`, `Exam: ${st.en}`) : full ? t('الامتحان الشامل', 'Full exam') : t('اختبار', 'Quiz');
  if (!bank.length || !allowed) return <Screen title={title}><Empty icon="lock-closed" title={t('الاختبار مش متاح دلوقتي', 'Quiz not available')} body={t('خلص الدروس اللي قبله الأول.', 'Finish the lessons before it first.')} /></Screen>;
  return <Run key={round} qs={qs} title={title} kind={l ? 'lesson' : full ? 'full' : 'stage'} refId={id} again={() => setRound((x) => x + 1)} />;
}

type Result = { correct: number; total: number; passed: boolean };
function Run({ qs, title, kind, refId, again }: { qs: Question[]; title: string; kind: 'lesson' | 'stage' | 'full'; refId: string; again: () => void }) {
  const { theme: { c }, t, act, prefs, snap, rules } = useStore();
  useStudyTimer();
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<Record<string, Answer>>({});
  const [res, setRes] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const q = qs[i];
  const l = kind === 'lesson' ? lessonById.get(refId) : undefined;

  if (!res) return (
    <Screen title={title}>
      <Row><View style={{ flex: 1 }}><Bar value={(i + 1) / qs.length} /></View><T size={13} w="b">{i + 1} / {qs.length}</T></Row>
      <QuestionView key={q.id} q={q} value={ans[q.id]} onChange={(a) => setAns((x) => ({ ...x, [q.id]: a }))} />
      <Row style={{ marginTop: 6 }}>
        {i > 0 ? <Btn kind="soft" title={t('السابق', 'Back')} onPress={() => setI(i - 1)} /> : null}
        <View style={{ flex: 1 }}><Btn disabled={!answered(q, ans[q.id]) || busy} title={i + 1 < qs.length ? t('التالي', 'Next') : t('سلّم الإجابات', 'Submit')} onPress={async () => {
          if (i + 1 < qs.length) return setI(i + 1);
          setBusy(true);
          const out: Result[] = [];
          const ok = await act(async (r) => { out[0] = await r.saveAttempt({ kind, ref: refId, passMark: prefs.passMark, results: qs.map((x) => ({ id: x.id, ok: isRight(x, ans[x.id]) })) }); });
          setBusy(false);
          if (ok && out[0]) setRes(out[0]);
        }} /></View>
      </Row>
    </Screen>);

  const wrong = qs.filter((x) => !isRight(x, ans[x.id]));
  const score = res.correct / res.total;
  const p = l ? snap.progress.get(l.id) : undefined;
  const left = l ? requiredParts(l, rules).filter((x) => !partDone(p, x)) : [];
  const nextL = l ? lessons.filter((x) => x.stage === l.stage)[l.n] : undefined;
  // The parts of the lesson behind the wrong answers, shown again right here.
  const again2 = [...new Map(wrong.filter((x) => x.ref !== undefined).map((x) => { const le = questionById.get(x.id)!.lesson; return [`${le.id}-${x.ref}`, { le, s: le.sections[x.ref!] }]; })).entries()];
  return (
    <Screen title={title}>
      <Card style={{ alignItems: 'center', gap: 10 }}>
        <Ring value={score} size={120} color={res.passed ? c.ok : c.bad} track={c.raised}><T w="b" size={26} center>{Math.round(score * 100)}%</T></Ring>
        <T w="b" size={20} color={res.passed ? c.ok : c.bad} center>{res.passed ? t('نجحت', 'Passed') : t('لسه شوية', 'Not yet')}</T>
        <T color={c.sub} center>{t(`${res.correct} صح من ${res.total}. النجاح من ${prefs.passMark}%.`, `${res.correct} right out of ${res.total}. Pass mark ${prefs.passMark}%.`)}</T>
      </Card>
      {l && res.passed ? <Card><T w="b">{t('فاهم الدرس قد إيه؟', 'How well do you understand it?')}</T>
        <Row style={{ flexWrap: 'wrap' }}>{[t('محتاج أراجعه', 'I need to review'), t('فاهمه', 'I get it'), t('أقدر أشرحه لحد', 'I could teach it')].map((x, k) => <Chip key={k} title={x} on={p?.confidence === k + 1} onPress={() => void act((r) => r.setConfidence(l.id, k + 1))} />)}</Row></Card> : null}
      {l && res.passed ? (left.length
        ? <Btn title={t(`فاضل: ${left.map((x) => partName(x, t)).join(' و ')}`, `Left: ${left.map((x) => partName(x, t)).join(', ')}`)} onPress={() => router.replace({ pathname: '/lesson/[id]', params: { id: l.id, part: left[0] } })} />
        : nextL ? <Btn icon="play" title={t(`الدرس الجاي: ${nextL.title}`, `Next: ${nextL.en}`)} onPress={() => router.replace({ pathname: '/lesson/[id]', params: { id: nextL.id } })} /> : <Btn title={t('ارجع للمرحلة', 'Back to the stage')} onPress={() => router.replace({ pathname: '/stage/[id]', params: { id: l.stage } })} />) : null}
      <H icon="list">{t('مراجعة إجاباتك', 'Your answers')}</H>
      {qs.map((x, k) => {
        const ok = isRight(x, ans[x.id]), a = ans[x.id], le = questionById.get(x.id)!.lesson;
        const mine = typeof a === 'boolean' ? (a ? 'صح' : 'غلط') : Array.isArray(a) ? a.map((y, n) => `${n + 1}. ${y}`).join('\n') : a ?? '';
        const cmd = x.kind === 'command';
        return (
          <Card key={x.id} style={{ borderColor: ok ? c.ok : c.bad }}>
            <View {...dirAttr('rtl')} style={{ flexDirection: 'row', gap: 8, ...dirStyle('rtl') }}><Icon n={ok ? 'checkmark-circle' : 'close-circle'} color={ok ? c.ok : c.bad} /><View style={{ flex: 1 }}><Rich md={`${k + 1}. ${x.q}`} /></View></View>
            {x.code ? <CodeBlock code={x.code} where="Code" /> : null}
            {!ok ? <><T size={13} w="b" color={c.bad} ar>إجابتك</T>{cmd ? <CodeBlock code={mine} /> : <Rich md={mine} size={15} />}</> : null}
            <T size={13} w="b" color={c.ok} ar>{ok ? 'إجابتك صح' : 'الإجابة الصح'}</T>{cmd ? <CodeBlock code={rightAnswerText(x)} /> : <Rich md={rightAnswerText(x)} size={15} />}
            <Rich md={x.explain} size={15} color={c.sub} />
            {kind !== 'lesson' && !ok ? <Btn small kind="soft" title={t(`راجع درس: ${le.title}`, `Review: ${le.en}`)} onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: le.id, part: 'read' } })} /> : null}
          </Card>);
      })}
      {kind === 'lesson' && again2.length ? <><H icon="school">{t('نشرح تاني اللي غلطت فيه', 'The parts you missed, again')}</H>{again2.map(([k, { s }]) => <Card key={k}><T w="b" size={17} ar>{s.h}</T><Rich md={s.md} />{s.diagram ? <DiagramView d={s.diagram} /> : null}</Card>)}</> : null}
      {l && !res.passed ? <Card style={{ backgroundColor: c.warnSoft, borderColor: c.warnSoft }}><T w="b">{t('تدريب إضافي قبل ما تعيد', 'Practice before you retry')}</T><Rich md={l.lab.extra} size={15} /></Card> : null}
      <Btn kind={res.passed ? 'soft' : 'main'} icon="refresh" title={t('اختبار جديد بأسئلة مختلفة', 'New quiz')} onPress={again} />
    </Screen>);
}
