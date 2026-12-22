import { router } from 'expo-router';
import { lessons, stages } from '../../content';
import { showPct, topicCount, topicsWritten } from '../../domain/progress';
import { stageLock } from '../../domain/unlock';
import { useStats } from '../../state/derived';
import { useStore } from '../../state/store';
import { Grid } from '../../ui/wide';
import { Bar, Card, Chip, Icon, Row, Screen, T } from '../../ui/kit';
import { View } from 'react-native';

export default function Roadmap() {
  const { theme: { c }, t, ctx } = useStore();
  const s = useStats();
  return (
    <Screen title={t('خريطة المسار', 'DevOps Roadmap')} back={false} grid>
      <Card><Row><T style={{ flex: 1 }} w="m">{t('المسار كله', 'Whole roadmap')}</T><T w="b">{showPct(s.overall)}%</T></Row><Bar value={s.overall} />
        <T size={13} color={c.sub}>{t('النسبة محسوبة على كل مواضيع الـ 14 مرحلة، حتى اللي لسه ما اتكتبتش.', 'Counts every topic of the 14 stages, including the ones not written yet.')}</T></Card>
      <Grid min={420}>{stages.map((st) => {
        const p = s.pct.get(st.id) ?? 0, w = topicsWritten(st, lessons), n = topicCount(st), lock = stageLock(st, ctx);
        return (
          <Card key={st.id} onPress={() => router.push({ pathname: '/stage/[id]', params: { id: st.id } })}>
            <Row style={{ alignItems: 'flex-start' }}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: p >= 1 ? c.okSoft : w ? c.soft : c.raised, alignItems: 'center', justifyContent: 'center' }}>
                {p >= 0.99999 ? <Icon n="checkmark" color={c.ok} /> : <T w="b" color={w ? c.accent : c.sub} center>{st.n}</T>}
              </View>
              <View style={{ flex: 1 }}><T w="b" size={17}>{t(st.ar, st.en)}</T><T size={13} color={c.sub} ar>{st.desc}</T></View>
              {w && !lock.open ? <Icon n="lock-closed" size={18} color={c.sub} /> : null}
            </Row>
            <Row><View style={{ flex: 1 }}><Bar value={p} /></View><T size={13} w="b">{showPct(p)}%</T></Row>
            <Row style={{ flexWrap: 'wrap', gap: 6 }}>
              <Chip title={w === n ? t(`${n} موضوع، كلهم مكتوبين`, `${n} topics, all written`) : w ? t(`${w} من ${n} موضوع مكتوب`, `${w} of ${n} topics written`) : t(`${n} موضوع، الدروس لسه ما اتكتبتش`, `${n} topics, lessons not written yet`)} />
              {st.paid ? <Chip icon="warning" title={t('فيها خدمات ممكن تكلف فلوس', 'Includes services that can cost money')} /> : null}
            </Row>
          </Card>
        );
      })}</Grid>
    </Screen>
  );
}
