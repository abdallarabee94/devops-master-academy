import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { partWeights } from '../domain/config';
import { canSave, canShare, here } from '../native/files';
import { pickBackup, saveBackup, shareBackup } from '../state/backup';
import { useStore } from '../state/store';
import { confirm } from '../ui/confirm';
import { Btn, Card, Chip, H, Icon, IconBtn, Row, Screen, T } from '../ui/kit';
import { accents, type AccentId } from '../ui/theme';
import { dailyOptions, minutesName } from './welcome';

export default function Settings() {
  const { t, theme: { c, dark }, prefs, setPref, act, say, repo } = useStore();
  const [busy, setBusy] = useState(false);
  const w = prefs.videoRequired ? partWeights.withVideo : partWeights.normal;
  const backupError = (e: unknown) => {
    const m = String((e as Error)?.message ?? e);
    say(m === 'not-a-backup' ? t('الملف ده مش نسخة احتياطية من التطبيق', 'That file is not a backup of this app') : m === 'newer-backup' ? t('النسخة دي من إصدار أحدث. حدّث التطبيق الأول', 'This backup is from a newer version. Update the app first') : m);
  };
  const Step = ({ value, minus, plus, label }: { value: string; minus: () => void; plus: () => void; label: string }) => <Row><T style={{ flex: 1 }}>{label}</T><IconBtn n="remove-circle-outline" color={c.accent} label={`${label} -`} onPress={minus} /><T w="b" style={{ minWidth: 56 }} center>{value}</T><IconBtn n="add-circle-outline" color={c.accent} label={`${label} +`} onPress={plus} /></Row>;
  return (
    <Screen title={t('الإعدادات', 'Settings')}>
      <H icon="color-palette">{t('الشكل', 'Look')}</H>
      <Card>
        <T w="m">{t('اللغة', 'Language')}</T><Row><Chip title="العربية" on={prefs.lang === 'ar'} onPress={() => void setPref('lang', 'ar')} /><Chip title="English" on={prefs.lang === 'en'} onPress={() => void setPref('lang', 'en')} /></Row>
        {prefs.lang === 'en' ? <T size={13} color={c.sub}>The interface is in English. Lessons are in Arabic only for now.</T> : null}
        <T w="m">{t('الوضع', 'Mode')}</T><Row style={{ flexWrap: 'wrap' }}>{([['system', t('زي الجهاز', 'Same as device')], ['light', t('فاتح', 'Light')], ['dark', t('غامق', 'Dark')]] as const).map(([k, n]) => <Chip key={k} title={n} on={prefs.mode === k} onPress={() => void setPref('mode', k)} />)}</Row>
        <T w="m">{t('لون التطبيق', 'Colour')}</T><Row>{(Object.keys(accents) as AccentId[]).map((k) => <Pressable key={k} accessibilityRole="radio" accessibilityLabel={k} aria-checked={prefs.accent === k} onPress={() => void setPref('accent', k)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: dark ? accents[k].dark : accents[k].light, alignItems: 'center', justifyContent: 'center' }}>{prefs.accent === k ? <Icon n="checkmark" color={c.onAccent} /> : null}</Pressable>)}</Row>
        <Step label={t('حجم الخط', 'Font size')} value={`${Math.round(prefs.scale * 100)}%`} minus={() => void setPref('scale', Math.max(0.85, +(prefs.scale - 0.05).toFixed(2)))} plus={() => void setPref('scale', Math.min(1.4, +(prefs.scale + 0.05).toFixed(2)))} />
      </Card>
      <H icon="school">{t('التعلم', 'Learning')}</H>
      <Card>
        <T w="m">{t('هدف اليوم', 'Daily goal')}</T><Row style={{ flexWrap: 'wrap' }}>{dailyOptions.map((m) => <Chip key={m} title={minutesName(m, t)} on={prefs.dailyMinutes === m} onPress={() => void setPref('dailyMinutes', m)} />)}</Row>
        <Step label={t('مدة مخصصة (دقيقة)', 'Custom (minutes)')} value={String(prefs.dailyMinutes)} minus={() => void setPref('dailyMinutes', Math.max(10, prefs.dailyMinutes - 5))} plus={() => void setPref('dailyMinutes', Math.min(600, prefs.dailyMinutes + 5))} />
        <Step label={t('درجة النجاح', 'Pass mark')} value={`${prefs.passMark}%`} minus={() => void setPref('passMark', Math.max(50, prefs.passMark - 5))} plus={() => void setPref('passMark', Math.min(100, prefs.passMark + 5))} />
        <Pressable accessibilityRole="switch" aria-checked={prefs.videoRequired} onPress={() => void setPref('videoRequired', !prefs.videoRequired)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}><T style={{ flex: 1 }}>{t('الفيديو شرط لإكمال الدرس', 'Video required to finish a lesson')}</T><Icon n={prefs.videoRequired ? 'toggle' : 'toggle-outline'} size={36} color={prefs.videoRequired ? c.accent : c.sub} /></Pressable>
        <View style={{ backgroundColor: c.raised, borderRadius: 12, padding: 12 }}><T w="m" size={14}>{t('التقدم بيتحسب إزاي؟', 'How is progress counted?')}</T><T size={13} color={c.sub}>{t(`الشرح ${w.read * 100}%، ${w.video ? `الفيديو ${w.video * 100}%، ` : ''}الـ Lab ${w.lab * 100}%، والاختبار ${Math.round(w.quiz * 100)}%. فتح الدرس لوحده مش بيزود حاجة. نسبة المرحلة متوسط كل مواضيعها، واللي لسه ما اتكتبش بيتحسب صفر.`, `Lesson ${w.read * 100}%, ${w.video ? `video ${w.video * 100}%, ` : ''}lab ${w.lab * 100}%, quiz ${Math.round(w.quiz * 100)}%. Opening a lesson adds nothing. A stage is the average of all its topics; unwritten ones count as zero.`)}</T></View>
      </Card>
      <Card onPress={() => router.push('/reminders')}><Row><Icon n="notifications" color={c.accent} /><View style={{ flex: 1 }}><T w="b">{t('التذكيرات', 'Reminders')}</T><T size={13} color={c.sub}>{prefs.remind.on ? t('شغالة', 'On') : t('مقفولة', 'Off')}</T></View></Row></Card>
      <H icon="cloud-download">{t('النسخة الاحتياطية', 'Backup')}</H>
      <Card>
        <T color={c.sub} size={14}>{t(`بياناتك محفوظة على ${here.ar} بس، فاحفظ نسخة كل فترة. ولو بتذاكر على الموبايل واللاب توب، كل واحد ليه تقدمه: احفظ نسخة من واحد ورجعها على التاني.`, `Your data is only in this ${here.en}, so save a copy now and then. The phone and the laptop each keep their own progress: save a copy on one and restore it on the other.`)}</T>
        {canSave ? <Btn kind="soft" icon="save" title={canShare ? t('احفظ نسخة على الموبايل', 'Save a backup on this phone') : t('احفظ نسخة احتياطية', 'Save a backup')} disabled={busy} onPress={async () => { setBusy(true); try { if (await saveBackup(repo)) say(t('النسخة اتحفظت', 'Backup saved')); } catch (e) { backupError(e); } setBusy(false); }} /> : null}
        {canShare ? <Btn kind="soft" icon="share" title={t('ابعت نسخة احتياطية', 'Share a backup')} disabled={busy} onPress={async () => { setBusy(true); try { await shareBackup(repo); } catch (e) { backupError(e); } setBusy(false); }} /> : null}
        <Btn kind="soft" icon="download" title={t('رجّع نسخة احتياطية', 'Restore a backup')} disabled={busy} onPress={async () => {
          setBusy(true);
          try {
            const b = await pickBackup();
            if (b && await confirm(t('ترجع النسخة دي؟', 'Restore this backup?'), t(`هتحل محل كل تقدمك الحالي على ${here.ar}.`, `It replaces all the progress in this ${here.en}.`), t('رجّعها', 'Restore'), t('لا', 'No'))) {
              await repo.importAll(b);
              if (await act(async () => undefined)) say(t('رجعت بياناتك', 'Your data is back'));
            }
          } catch (e) { backupError(e); }
          setBusy(false);
        }} />
        <Btn kind="bad" icon="trash" title={t('امسح كل بياناتي وابدأ من جديد', 'Erase everything and start again')} disabled={busy} onPress={async () => {
          if (!(await confirm(t('تمسح كل حاجة؟', 'Erase everything?'), t('تقدمك ودرجاتك وملاحظاتك، والدروس اللي ضفتها أو عدلتها، هتتمسح نهائي. احفظ نسخة احتياطية الأول لو ممكن تحتاجها.', 'Your progress, scores, notes and the lessons you added or changed will be erased for good.'), t('امسح', 'Erase'), t('لا', 'No')))) return;
          if (await act((r) => r.resetAll())) router.replace('/welcome');
        }} />
      </Card>
      <T size={12} color={c.sub} center>{t('الإصدار', 'Version')} {Constants.expoConfig?.version ?? '—'}</T>
    </Screen>);
}
