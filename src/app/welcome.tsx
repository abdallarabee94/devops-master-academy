import { count } from '../ui/count';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Image, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../state/store';
import { Btn, Card, Chip, Icon, Row, Screen, T, type IconName } from '../ui/kit';

export const dailyOptions = [30, 60, 120, 180, 240];
export const minutesName = (m: number, t: (a: string, e: string) => string) => (m < 60 ? t(`${count(m, 'minute')}`, `${m} min`) : m === 60 ? t('ساعة', '1 hour') : m === 120 ? t('ساعتين', '2 hours') : t(`${count(m / 60, 'hour')}`, `${m / 60} hours`));
export default function Welcome() {
  const { theme: { c }, t, prefs, setPref } = useStore();
  const top = useSafeAreaInsets().top;
  const [going, setGoing] = useState(false);
  if (prefs.welcomed && !going) return <Redirect href="/" />;
  const start = async (test: boolean) => { setGoing(true); if (await setPref('welcomed', true)) { router.replace('/'); if (test) router.push('/placement'); } else setGoing(false); };
  const Line = ({ n, a }: { n: IconName; a: string }) => <Row style={{ alignItems: 'flex-start' }}><Icon n={n} color={c.accent} /><T style={{ flex: 1 }}>{a}</T></Row>;
  return (
    <Screen header={<View style={{ height: top + 8 }} />}>
      <View style={{ backgroundColor: c.hero, borderRadius: 24, padding: 22, alignItems: 'center', gap: 8 }}>
        <Image source={require('../../assets/icon.png')} style={{ width: 96, height: 96, borderRadius: 24 }} />
        <T w="b" size={24} color={c.heroText} center>DevOps Master Academy</T>
        <T color={c.heroSub} center>{t('من أساسيات الكمبيوتر لحد DevOps Engineer، خطوة خطوة.', 'From computer basics to DevOps Engineer, step by step.')}</T>
      </View>
      <Row style={{ justifyContent: 'center' }}><Chip title="العربية" on={prefs.lang === 'ar'} onPress={() => void setPref('lang', 'ar')} /><Chip title="English" on={prefs.lang === 'en'} onPress={() => void setPref('lang', 'en')} /></Row>
      <Card>
        <Line n="book" a={t('كل درس: شرح بسيط، وبعده Lab على جهازك، وبعده اختبار.', 'Each lesson: a simple explanation, a lab on your computer, then a quiz.')} />
        <Line n="lock-open" a={t('كل الدروس مفتوحة. فيه ترتيب مقترح، وتقدر تروح لأي درس في أي وقت.', 'Every lesson is open. There is a suggested order, and you can go to any lesson at any time.')} />
        <Line n="phone-portrait" a={t('تقدمك بيتحفظ على جهازك، والدروس بتشتغل من غير إنترنت. الفيديوهات بس محتاجة نت.', 'Progress stays on your phone and lessons work offline. Only videos need the internet.')} />
      </Card>
      <Card><T w="b">{t('هتذاكر قد إيه في اليوم؟', 'How long will you study each day?')}</T><Row style={{ flexWrap: 'wrap' }}>{dailyOptions.map((m) => <Chip key={m} title={minutesName(m, t)} on={prefs.dailyMinutes === m} onPress={() => void setPref('dailyMinutes', m)} />)}</Row></Card>
      <Btn icon="speedometer" title={t('ابدأ باختبار تحديد المستوى', 'Start with the placement test')} onPress={() => void start(true)} />
      <Btn kind="plain" title={t('ابدأ من أول درس', 'Start from lesson one')} onPress={() => void start(false)} />
    </Screen>);
}
