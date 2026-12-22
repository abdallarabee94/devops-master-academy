import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { canPrint, printHtml } from '../../native/print';
import { certificateHtml, dateText } from '../../state/documents';
import { useAwards } from '../../state/learn';
import { useStore } from '../../state/store';
import { Btn, Card, Empty, Icon, Screen, T } from '../../ui/kit';
import { useInputStyle } from '../../ui/lesson/NotesTab';

export default function CertificateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, theme: { c }, prefs, setPref, say } = useStore();
  const st = useInputStyle();
  const x = useAwards().certs.find((y) => y.id === id);
  const [name, setName] = useState(prefs.name);
  const title = t('الشهادة', 'Certificate');
  if (!x?.ready) return <Screen title={title}><Empty icon="lock-closed" title={t('الشهادة لسه مقفولة', 'Not earned yet')} body={t('خلص كل مواضيع المرحلة ونجح في امتحانها.', 'Finish every topic of the stage and pass its exam.')} /></Screen>;
  return (
    <Screen title={title}>
      <View style={{ borderWidth: 6, borderColor: '#0F1B3D', borderRadius: 10, backgroundColor: '#FFFFFF', padding: 18, gap: 6, alignItems: 'center' }}>
        <Icon n="ribbon" size={42} color="#0B7A75" /><T size={13} color="#55607E" center>DevOps Master Academy</T><T w="b" size={26} color="#0F1B3D" center>{t('شهادة إتمام', 'Certificate of completion')}</T>
        <T color="#131B33" center>{t('خلص بنجاح', 'Successfully completed by')}</T><T w="b" size={22} color="#0B7A75" center>{prefs.name || t('اكتب اسمك تحت', 'Write your name below')}</T>
        <T w="b" size={18} color="#131B33" center>{t(x.ar, x.en)}</T>
        <T size={13} color="#55607E" center>{x.score === null ? '' : t(`نتيجة الامتحان ${Math.round(x.score * 100)}% · `, `Exam ${Math.round(x.score * 100)}% · `)}{dateText(x.date!)}</T>
        <T size={11} color="#55607E" center>{t('شهادة إتمام تعليمية شخصية، وليست شهادة مهنية معتمدة.', 'A personal completion certificate, not a professional accreditation.')}</T>
      </View>
      <Card><T w="m">{t('الاسم على الشهادة', 'Name on the certificate')}</T><TextInput accessibilityLabel={t('الاسم على الشهادة', 'Name on the certificate')} value={name} onChangeText={setName} maxLength={60} style={st} /><Btn small kind="soft" title={t('احفظ الاسم', 'Save the name')} disabled={name.trim() === prefs.name} onPress={() => void setPref('name', name.trim())} /></Card>
      {canPrint ? <Btn icon="print" title={t('احفظها PDF أو اطبعها', 'Save as PDF or print')} disabled={!prefs.name} onPress={() => void printHtml('DevOps Academy Certificate', certificateHtml(x, prefs.name)).catch(() => say(t('شاشة الطباعة ما فتحتش', 'The print screen did not open')))} /> : <T size={13} color={c.sub} center>{t('حفظ الـ PDF متاح في نسخة الـ APK.', 'Saving a PDF needs the APK.')}</T>}
    </Screen>);
}
