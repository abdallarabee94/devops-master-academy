import { router } from 'expo-router';
import { useStore } from '../state/store';
import { Btn, Empty, Screen } from '../ui/kit';
export default function NotFound() {
  const { t } = useStore();
  return <Screen title="404"><Empty icon="help-circle" title={t('الصفحة دي مش موجودة', 'Page not found')} body={t('الرابط قديم أو فيه غلطة.', 'The link is old or wrong.')} /><Btn title={t('الرئيسية', 'Home')} onPress={() => router.replace('/')} /></Screen>;
}
