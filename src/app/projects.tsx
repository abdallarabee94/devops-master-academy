import { count } from '../ui/count';
import { router } from 'expo-router';
import { View } from 'react-native';
import { projects, stageById } from '../content';
import type { Project } from '../content/types';
import { useStore } from '../state/store';
import { Grid } from '../ui/wide';
import { Bar, Card, H, Icon, Row, Screen, T } from '../ui/kit';

export const tierName = (x: Project['tier'], t: (a: string, e: string) => string) => ({ beginner: t('مبتدئ', 'Beginner'), intermediate: t('متوسط', 'Intermediate'), advanced: t('متقدم', 'Advanced') })[x];
export default function Projects() {
  const { t, theme: { c }, snap } = useStore();
  const done = projects.filter((p) => snap.projects.get(p.id)?.done_at).length;
  return (
    <Screen title={t('المشاريع العملية', 'Projects')} grid>
      <Card><Row><T w="b" style={{ flex: 1 }}>{t(`خلصت ${done} من ${projects.length}`, `${done} of ${projects.length} finished`)}</T></Row><Bar value={done / projects.length} color={c.ok} /><T size={13} color={c.sub}>{t('المشاريع مفتوحة كلها. مكتوب جنب كل واحد المرحلة اللي يستحسن تخلصها قبله.', 'All projects are open. Each one names the stage to finish first.')}</T></Card>
      {(['beginner', 'intermediate', 'advanced'] as const).map((tier) => <View key={tier} style={{ gap: 12 }}><H icon={tier === 'beginner' ? 'leaf' : tier === 'intermediate' ? 'build' : 'rocket'}>{tierName(tier, t)}</H>
        <Grid min={340}>{projects.filter((p) => p.tier === tier).map((p) => { const r = snap.projects.get(p.id), n = snap.projectSteps.get(p.id)?.size ?? 0; return (
          <Card key={p.id} onPress={() => router.push({ pathname: '/project/[id]', params: { id: p.id } })}>
            <Row><Icon n={r?.done_at ? 'checkmark-circle' : n ? 'ellipsis-horizontal-circle' : 'folder-open-outline'} size={26} color={r?.done_at ? c.ok : c.accent} /><View style={{ flex: 1 }}><T w="b">{t(p.title, p.en)}</T><T size={12} color={c.sub}>{p.stages.map((s) => t(stageById.get(s)!.ar, stageById.get(s)!.en)).join(' · ')} · {t(`حوالي ${count(p.hours, 'hour')}`, `about ${p.hours} h`)}</T></View>{p.paid ? <Icon n="cash-outline" size={19} color={c.warn} /> : null}</Row>
            {n && !r?.done_at ? <Bar value={n / p.steps.length} h={6} /> : null}</Card>); })}</Grid></View>)}
    </Screen>);
}
