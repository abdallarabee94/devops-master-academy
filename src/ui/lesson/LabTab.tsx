import { useState } from 'react';
import { dirAttr, dirStyle } from '../dir';
import { Pressable, View } from 'react-native';
import type { Lesson } from '../../content/types';
import { partDone } from '../../domain/progress';
import { duration } from '../../state/derived';
import { useStore } from '../../state/store';
import { Photos } from '../Photos';
import { Btn, Card, Chip, CodeBlock, H, Icon, Rich, Row, T } from '../kit';

export function LabTab({ l, next }: { l: Lesson; /** Not there in a preview, where nothing is saved. */ next?: () => void }) {
  const { theme: { c }, t, act, snap, rtl } = useStore();
  const steps = snap.labSteps.get(l.id) ?? new Set<number>();
  const lab = l.lab, done = partDone(snap.progress.get(l.id), 'lab');
  // The last tick is the learner's own check of the result, saved as step number `steps.length`.
  const verify = lab.steps.length;
  const ready = [...lab.steps.keys(), verify].every((i) => steps.has(i));
  const [hint, setHint] = useState(!next);
  const [answer, setAnswer] = useState(!next);
  const Tick = ({ i, label }: { i: number; label: string }) => {
    const on = steps.has(i);
    return <Pressable accessibilityRole="checkbox" aria-checked={on} onPress={() => void act((r) => r.setLabStep(l.id, i, !on))} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44 }}><Icon n={on ? 'checkbox' : 'square-outline'} color={on ? c.ok : c.sub} /><T w="m" color={on ? c.ok : c.text}>{label}</T></Pressable>;
  };
  return (
    <>
      <Card style={{ backgroundColor: c.soft, borderColor: c.soft }}><T w="b" size={18} ar>{lab.title}</T>{lab.goal ? <Rich md={lab.goal} /> : null}</Card>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}><Chip icon="time-outline" title={duration(lab.minutes * 60, t)} />{l.own ? null : <Chip icon="pricetag" title={t('مجاني، على جهازك', 'Free, on your computer')} />}{lab.tools.map((x) => <Chip key={x} title={x} />)}</Row>
      {lab.needs?.length ? <Card><T w="b">{t('قبل ما تبدأ', 'Before you start')}</T>{lab.needs.map((x, i) => <Rich key={i} md={`- ${x}`} size={15} />)}</Card> : null}
      {lab.steps.map((s, i) => (
        <Card key={i} style={steps.has(i) ? { borderColor: c.ok } : undefined}>
          <View {...dirAttr('rtl')} style={{ flexDirection: 'row', gap: 10, ...dirStyle('rtl') }}><View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: steps.has(i) ? c.okSoft : c.soft, alignItems: 'center', justifyContent: 'center' }}><T size={13} w="b" color={steps.has(i) ? c.ok : c.accent} center>{i + 1}</T></View><View style={{ flex: 1 }}><Rich md={s.do} /></View></View>
          {s.explain ? <Rich md={s.explain} size={15} color={c.sub} /> : null}
          {s.cmd ? <CodeBlock code={s.cmd} where={s.where ?? 'Ubuntu'} /> : null}
          {s.expect ? <View style={{ gap: 4 }}><T size={13} w="b" color={c.sub}>{t('المفروض تشوف', 'You should see')}</T><Rich md={s.expect} size={14} /></View> : null}
          <Tick i={i} label={t('نفذت الخطوة', 'Step done')} />
        </Card>))}
      <Card style={{ borderColor: c.ok }}><T w="b" color={c.ok}>{t('اتأكد إن الشغل صح', 'Check the result')}</T>{lab.verify ? <Rich md={lab.verify} /> : null}<Tick i={verify} label={t('اتأكدت والنتيجة طلعت زي المطلوب', 'I checked and the result is right')} /><T size={13} color={c.sub}>{t('ممكن تحفظ Screenshot للنتيجة.', 'You can keep a screenshot of the result.')}</T><Photos kind="lab" refId={l.id} /></Card>
      {lab.troubleshooting.length ? <H icon="build">{t('لو حاجة ما اشتغلتش', 'If something went wrong')}</H> : null}
      {lab.troubleshooting.map((x, i) => <Card key={i}><Rich md={`**المشكلة:** ${x.p}`} size={15} /><Rich md={`**الحل:** ${x.s}`} size={15} /></Card>)}
      {lab.cleanup ? <Card><T w="b">{t('نضف بعد ما تخلص', 'Clean up')}</T><Rich md={lab.cleanup} size={15} /></Card> : null}
      {lab.cost ? <Card style={{ backgroundColor: c.warnSoft, borderColor: c.warnSoft }}><Row><Icon n="cash" color={c.warn} /><T w="b" style={{ flex: 1 }}>{t('لو هتعمله على حساب حقيقي', 'On a real cloud account')}</T></Row><Rich md={lab.cost} size={15} /></Card> : null}
      {lab.extra ? <Card><T w="b">{t('تحدي إضافي', 'Extra challenge')}</T><Rich md={lab.extra} size={15} /></Card> : null}
      {l.exercise.q ? <><H icon="create">{t('تمرين الدرس', 'Exercise')}</H>
      <Card><Rich md={l.exercise.q} />
        {l.exercise.hint ? (hint ? <Rich md={`> ${l.exercise.hint}`} size={15} /> : <Btn small kind="soft" title={t('عاوز تلميح', 'Show a hint')} onPress={() => setHint(true)} />) : null}
        {answer ? <><T w="b" color={c.ok}>{t('الحل', 'Answer')}</T><Rich md={l.exercise.answer} size={15} /></> : <Btn small kind="soft" title={t('حليت، وريني الحل', 'Show the answer')} onPress={() => setAnswer(true)} />}
      </Card></> : null}
      {next && !ready && !done ? <T size={14} color={c.sub} center>{t('علّم على كل الخطوات والتأكد من النتيجة عشان الـ Lab يتحسب.', 'Tick every step and the check to finish the lab.')}</T> : null}
      {next ? <Btn title={done ? t('كمل', 'Continue') : t('خلصت الـ Lab', 'Finish the lab')} icon="flask" disabled={!ready && !done} onPress={() => { void act((r) => r.completePart(l.id, 'lab')); next(); }} /> : null}
      {rtl ? null : <T size={12} color={c.sub}>Lab text is available in Arabic only for now.</T>}
    </>
  );
}
