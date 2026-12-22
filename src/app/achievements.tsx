import { count } from '../ui/count';
import { router } from 'expo-router';
import { View } from 'react-native';
import { xpFor } from '../domain/awards';
import { useAwards } from '../state/learn';
import { useStats } from '../state/derived';
import { useStore } from '../state/store';
import { Bar, Card, H, Icon, Row, Screen, T, type IconName } from '../ui/kit';

export default function Achievements() {
  const { t, theme: { c }, snap, rtl } = useStore();
  const a = useAwards(), s = useStats();
  const got = a.badges.filter((b) => b.value >= b.goal);
  const next = a.badges.filter((b) => b.value < b.goal).sort((x, y) => y.value / y.goal - x.value / x.goal);
  const Ch = ({ x }: { x: (typeof a.week)[number] }) => <View style={{ gap: 5 }}><Row><Icon n={x.value >= x.goal ? 'checkmark-circle' : 'ellipse-outline'} size={19} color={x.value >= x.goal ? c.ok : c.sub} /><T style={{ flex: 1 }}>{t(x.ar, x.en)}</T><T size={13} w="b">{x.value} / {x.goal}</T></Row><Bar value={x.value / x.goal} h={6} color={x.value >= x.goal ? c.ok : undefined} /></View>;
  return (
    <Screen title={t('الإنجازات والشهادات', 'Achievements')}>
      <View style={{ backgroundColor: c.hero, borderRadius: 22, padding: 18, gap: 10 }}>
        <Row><View style={{ flex: 1 }}><T size={13} color={c.heroSub}>{t(`مستوى ${a.level}`, `Level ${a.level}`)}</T><T w="b" size={28} color={c.heroText}>{a.points} XP</T></View><View style={{ alignItems: 'center' }}><Icon n="flame" size={28} color="#FFB072" /><T w="b" color={c.heroText} center>{s.streak}</T><T size={11} color={c.heroSub} center>{t(`أحسن رقم ${a.best}`, `best ${a.best}`)}</T></View></Row>
        <Bar value={a.into / a.need} color="#3FD0C4" track="#2A3A6B" /><T size={12} color={c.heroSub}>{t(`فاضل ${count(a.need - a.into, 'point')} للمستوى ${a.level + 1}`, `${a.need - a.into} points to level ${a.level + 1}`)}</T>
      </View>
      <H icon="flag">{t('تحديات الأسبوع', 'This week')}</H><Card style={{ gap: 12 }}>{a.week.map((x) => <Ch key={x.id} x={x} />)}</Card>
      <H icon="calendar">{t('تحديات الشهر', 'This month')}</H><Card style={{ gap: 12 }}>{a.month.map((x) => <Ch key={x.id} x={x} />)}</Card>
      <H icon="ribbon">{t('الشهادات', 'Certificates')}</H>
      <Card><T size={13} color={c.sub}>{t('شهادات إتمام تعليمية من التطبيق ليك أنت، مش شهادات مهنية معتمدة. شهادة المرحلة محتاجة كل مواضيعها وامتحانها.', 'Personal completion certificates, not accredited ones. A stage needs all its topics and its exam.')}</T></Card>
      {a.certs.map((x) => <Card key={x.id} onPress={x.ready ? () => router.push({ pathname: '/certificate/[id]', params: { id: x.id } }) : undefined}><Row><Icon n={x.ready ? 'ribbon' : 'lock-closed-outline'} color={x.ready ? c.ok : c.sub} /><View style={{ flex: 1, gap: 4 }}><T w={x.ready ? 'b' : 'r'}>{t(x.ar, x.en)}</T>{x.ready ? null : x.examNeeded ? <T size={12} color={c.warn}>{t('فاضل امتحان المرحلة', 'Only the stage exam is left')}</T> : <Bar value={x.pct} h={5} />}</View>{x.ready ? <Icon n={rtl ? 'chevron-back' : 'chevron-forward'} size={18} color={c.sub} /> : <T size={12} color={c.sub}>{Math.floor(x.pct * 100)}%</T>}</Row></Card>)}
      <H icon="medal">{t(`الشارات (${got.length} من ${a.badges.length})`, `Badges (${got.length} of ${a.badges.length})`)}</H>
      {got.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{got.map((b) => <Card key={b.id} style={{ flexBasis: '30%', flexGrow: 1, alignItems: 'center', gap: 4, padding: 12, borderColor: c.ok }}><Icon n={b.icon as IconName} size={30} color={c.ok} /><T w="b" size={13} center>{t(b.ar, b.en)}</T>{snap.awards.get(b.id) ? <T size={10} color={c.sub} center>{new Date(snap.awards.get(b.id)!).toLocaleDateString('en-GB')}</T> : null}</Card>)}</View> : <Card><T color={c.sub}>{t('أول شارة بتيجي مع أول درس تخلصه.', 'The first badge comes with your first finished lesson.')}</T></Card>}
      <H icon="trending-up">{t('الجاية', 'Coming next')}</H>
      <Card style={{ gap: 12 }}>{next.slice(0, 8).map((b) => <Row key={b.id}><Icon n={b.icon as IconName} color={c.sub} /><View style={{ flex: 1, gap: 3 }}><T w="m" size={14}>{t(b.ar, b.en)}</T><T size={12} color={c.sub}>{t(b.how, b.howEn)}</T><Bar value={b.value / b.goal} h={5} /></View><T size={12} color={c.sub}>{b.value}/{b.goal}</T></Row>)}</Card>
      <Card style={{ backgroundColor: c.raised }}><T w="m">{t('النقاط بتيجي منين؟', 'Where do points come from?')}</T><T size={13} color={c.sub}>{t(`قراية درس ${xpFor.read}، فيديو ${xpFor.video}، Lab ${xpFor.lab}، نجاح في اختبار ${xpFor.quiz}، امتحان مرحلة ${xpFor.exam}، كل بطاقة مراجعة ${xpFor.review}، يوم مذاكرة ${xpFor.day}، الوصول لهدف اليوم ${xpFor.goal}، تحدي ${xpFor.challenge}، ومشروع من ${xpFor.project.beginner} لـ ${xpFor.project.advanced}.`, `Reading ${xpFor.read}, video ${xpFor.video}, lab ${xpFor.lab}, quiz ${xpFor.quiz}, stage exam ${xpFor.exam}, card ${xpFor.review}, study day ${xpFor.day}, daily goal ${xpFor.goal}, challenge ${xpFor.challenge}, project ${xpFor.project.beginner} to ${xpFor.project.advanced}.`)}</T></Card>
    </Screen>);
}
