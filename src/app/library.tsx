import { useMemo, useState } from 'react';
import { stages } from '../content';
import { allCommands, allTerms } from '../content/search';
import { useStore } from '../state/store';
import { Grid } from '../ui/wide';
import { Card, Chip, CodeBlock, IconBtn, Rich, Row, Screen, T } from '../ui/kit';

export default function Library() {
  const { t, theme: { c }, snap, act } = useStore();
  const [kind, setKind] = useState<'command' | 'term'>('command');
  const every = useMemo(() => ({ c: allCommands(), t: allTerms() }), []);
  const have = stages.filter((s) => every.c.some((x) => x.lesson.stage === s.id));
  const [stage, setStage] = useState(have.find((s) => s.id === 'linux')?.id ?? have[0]?.id ?? '');
  const commands = useMemo(() => every.c.filter((x) => x.lesson.stage === stage).sort((a, b) => a.c.localeCompare(b.c, 'en')), [stage, every]);
  const terms = useMemo(() => every.t.filter((x) => x.lesson.stage === stage).sort((a, b) => a.t.localeCompare(b.t, 'en')), [stage, every]);
  return (
    <Screen title={t('الأوامر والمصطلحات', 'Commands and terms')} grid>
      <Row><Chip title={t(`الأوامر (${every.c.length})`, `Commands (${every.c.length})`)} on={kind === 'command'} onPress={() => setKind('command')} /><Chip title={t(`المصطلحات (${every.t.length})`, `Terms (${every.t.length})`)} on={kind === 'term'} onPress={() => setKind('term')} /></Row>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>{have.map((s) => <Chip key={s.id} title={t(s.ar, s.en)} on={stage === s.id} onPress={() => setStage(s.id)} />)}</Row>
      <Grid min={380}>{kind === 'command' ? commands.map((x, i) => { const ref = `${x.lesson.id}|${x.c}`, fav = snap.favorites.some((f) => f.kind === 'command' && f.ref_id === ref); return (
        <Card key={ref + i}><Row><T w="b" size={14} color={c.accent} style={{ flex: 1 }}>{x.c}</T><IconBtn size={20} n={fav ? 'star' : 'star-outline'} color={fav ? c.warn : c.sub} label={t('مفضلة', 'Favourite')} onPress={() => void act((r) => r.toggleFavorite('command', ref, !fav))} /></Row>
          <CodeBlock code={x.ex ?? x.c} /><Rich md={x.d} size={15} /><T size={12} color={c.sub}>{t(x.lesson.title, x.lesson.en)}</T></Card>); })
        : terms.map((x, i) => <Card key={x.t + i}><T w="b" color={c.accent}>{x.t}</T><Rich md={x.ar} size={15} /><T size={12} color={c.sub}>{t(x.lesson.title, x.lesson.en)}</T></Card>)}</Grid>
    </Screen>);
}
