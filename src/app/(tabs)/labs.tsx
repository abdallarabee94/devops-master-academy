import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { lessons, stages } from '../../content';
import { partDone } from '../../domain/progress';
import { duration } from '../../state/derived';
import { useStore } from '../../state/store';
import { Grid } from '../../ui/wide';
import { Bar, Card, Chip, Icon, Row, Screen, T } from '../../ui/kit';

export default function Labs() {
  const { theme: { c }, t, snap, ctx, say } = useStore();
  const withLabs = stages.filter((s) => lessons.some((l) => l.stage === s.id));
  const [f, setF] = useState<string>('all');
  const list = lessons.filter((l) => l.lab.steps.length && (f === 'all' || l.stage === f));
  return (
    <Screen title="Labs" back={false} grid>
      <T color={c.sub}>{t('كل الـ Labs بتتنفذ على Ubuntu في WSL على جهازك، ومجانية بالكامل.', 'Every lab runs on Ubuntu in WSL on your computer, for free.')}</T>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}><Chip title={t('الكل', 'All')} on={f === 'all'} onPress={() => setF('all')} />{withLabs.map((s) => <Chip key={s.id} title={t(s.ar, s.en)} on={f === s.id} onPress={() => setF(s.id)} />)}</Row>
      <Grid min={340}>{list.map((l) => {
        const done = partDone(snap.progress.get(l.id), 'lab'), n = snap.labSteps.get(l.id)?.size ?? 0, of = l.lab.steps.length + 1;
        return <Card key={l.id} onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: l.id, part: 'lab' } })}>
          <Row><Icon n={done ? 'checkmark-circle' : 'flask'} color={done ? c.ok : c.accent} /><View style={{ flex: 1 }}><T w="m" ar>{l.lab.title}</T><T size={12} color={c.sub}>{t(l.title, l.en)} · {duration(l.lab.minutes * 60, t)}</T></View></Row>
          {n > 0 && !done ? <Bar value={n / of} h={6} /> : null}
        </Card>;
      })}</Grid>
    </Screen>);
}
