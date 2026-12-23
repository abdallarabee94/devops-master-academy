import { openLink } from '../../native/links';
import { dirAttr, dirStyle } from '../dir';
import { Pressable, View } from 'react-native';
import { lessonById } from '../../content';
import type { Lesson } from '../../content/types';
import { partDone } from '../../domain/progress';
import { duration } from '../../state/derived';
import { useStore } from '../../state/store';
import { DiagramView } from '../diagram';
import { Btn, Card, Chip, CodeBlock, H, Icon, Rich, Row, T, type IconName } from '../kit';
import { Listen } from './Listen';

export const levelName = { beginner: ['مبتدئ', 'Beginner'], intermediate: ['متوسط', 'Intermediate'], advanced: ['متقدم', 'Advanced'] } as const;
const Bullets = ({ items, icon }: { items: string[]; icon: IconName }) => {
  const { theme: { c } } = useStore();
  return <View {...dirAttr('rtl')} style={{ gap: 6, ...dirStyle('rtl') }}>{items.map((x, i) => <View key={i} style={{ flexDirection: 'row', gap: 8 }}><Icon n={icon} size={19} color={c.accent} /><View style={{ flex: 1 }}><Rich md={x} size={15} /></View></View>)}</View>;
};
export function ReadTab({ l, next }: { l: Lesson; /** Not there in a preview, where nothing is saved. */ next?: () => void }) {
  const { theme: { c }, t, act, snap, say, rtl } = useStore();
  const done = partDone(snap.progress.get(l.id), 'read');
  return (
    <>
      {!rtl ? <T size={13} color={c.sub}>Lesson text is available in Arabic only for now.</T> : null}
      <Row style={{ flexWrap: 'wrap', gap: 6 }}><Chip icon="time-outline" title={duration(l.minutes * 60, t)} /><Chip title={t(levelName[l.level][0], levelName[l.level][1])} />{l.prereqs.map((id) => lessonById.get(id)).map((x) => x && <Chip key={x.id} title={t(`يفضل قبله: ${x.title}`, `Better after: ${x.en}`)} />)}{l.own ? <Chip icon="person" title={t('من عندك', 'Yours')} /> : l.edited ? <Chip icon="create" title={t('معدّل', 'Edited')} /> : null}</Row>
      <Listen l={l} />
      {l.objectives.length ? <Card><T w="b">{t('هتتعلم إيه', 'You will learn')}</T><Bullets items={l.objectives} icon="checkmark" /></Card> : null}
      {l.simple ? <Card style={{ backgroundColor: c.soft, borderColor: c.soft }}><T w="b" color={c.accent}>{t('ببساطة', 'In simple words')}</T><Rich md={l.simple} /></Card> : null}
      {l.why ? <><H icon="help-circle">{t('ليه محتاجين ده؟', 'Why do we need it?')}</H><Rich md={l.why} /></> : null}
      {l.where ? <><H icon="briefcase">{t('بيتستخدم فين في الشغل؟', 'Where is it used at work?')}</H><Rich md={l.where} /></> : null}
      {l.example ? <Card><T w="b">{t('مثال من الواقع', 'A real example')}</T><Rich md={l.example} /></Card> : null}
      {l.sections.map((s, i) => <View key={i} style={{ gap: 10 }}><H>{s.h}</H><Rich md={s.md} />{s.diagram ? <DiagramView d={s.diagram} /> : null}</View>)}
      {l.commands.length ? <><H icon="terminal">{t('أوامر الدرس', 'Commands')}</H>{l.commands.map((x, i) => <Card key={i}><CodeBlock code={x.ex ?? x.c} /><Rich md={x.d} size={15} /></Card>)}</> : null}
      {l.mistakes.length ? <H icon="warning">{t('أخطاء شائعة', 'Common mistakes')}</H> : null}
      {l.mistakes.map((m, i) => <Card key={i}><View {...dirAttr('rtl')} style={{ flexDirection: 'row', gap: 8, ...dirStyle('rtl') }}><Icon n="close-circle" size={20} color={c.bad} /><View style={{ flex: 1 }}><Rich md={m.m} size={15} /></View></View><View {...dirAttr('rtl')} style={{ flexDirection: 'row', gap: 8, ...dirStyle('rtl') }}><Icon n="checkmark-circle" size={20} color={c.ok} /><View style={{ flex: 1 }}><Rich md={m.fix} size={15} /></View></View></Card>)}
      {l.terms.length ? <><H icon="book">{t('مصطلحات', 'Terms')}</H>
      <Card>{l.terms.map((x) => <View key={x.t}><T w="b" color={c.accent}>{x.t}</T><Rich md={x.ar} size={15} /></View>)}</Card></> : null}
      {l.summary.length ? <><H icon="list">{t('الملخص', 'Summary')}</H><Card><Bullets items={l.summary} icon="ellipse" /></Card></> : null}
      {l.sources.length ? <Card><T w="b">{t('مصادر إضافية', 'More sources')}</T>{l.sources.map((s) => <Pressable key={s.url} accessibilityRole="link" onPress={() => { openLink(s.url).catch(() => say(t('ما قدرتش أفتح الرابط', 'Could not open the link'))); }} style={{ paddingVertical: 6 }}><T color={c.accent}>{s.t}</T></Pressable>)}</Card> : null}
      {next ? <Btn title={done ? t('كمل', 'Continue') : t('قريت الدرس وفهمته', 'I read and understood it')} icon="checkmark-done" onPress={() => { void act((r) => r.completePart(l.id, 'read')); next(); }} /> : null}
    </>
  );
}
