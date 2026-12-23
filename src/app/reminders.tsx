import { useState } from 'react';
import { Pressable } from 'react-native';
import { askNotify, canNotify, notifyAllowed } from '../native/notify';
import { useStore } from '../state/store';
import { Btn, Card, Empty, Icon, IconBtn, Row, Screen, T } from '../ui/kit';

export default function RemindersScreen() {
  const { t, theme: { c }, prefs, setPref, say } = useStore();
  const r = prefs.remind;
  const [allowed, setAllowed] = useState(() => canNotify && notifyAllowed());
  const title = t('التذكيرات', 'Reminders');
  if (!canNotify) return <Screen title={title}><Empty icon="notifications-off" title={t('التذكيرات في نسخة الـ APK بس', 'Reminders need the APK')} body={t('سطب ملف الـ APK على الموبايل وهتلاقيها شغالة هنا. Expo Go والمتصفح مش بيدعموها بشكل يعتمد عليه.', 'Install the APK and they work here. Expo Go and the browser can not do them reliably.')} /></Screen>;
  const set = (x: Partial<typeof r>) => void setPref('remind', { ...r, ...x });
  const Switch = ({ k, name, sub }: { k: 'lesson' | 'review' | 'weekly' | 'open'; name: string; sub: string }) => { const v = r[k] !== false; return <Pressable accessibilityRole="switch" aria-checked={v} disabled={!r.on} onPress={() => set({ [k]: !v })} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50, opacity: r.on ? 1 : 0.5 }}><T style={{ flex: 1 }}>{name}{'\n'}<T size={12} color={c.sub}>{sub}</T></T><Icon n={v ? 'toggle' : 'toggle-outline'} size={36} color={v ? c.accent : c.sub} /></Pressable>; };
  const [h, m] = r.time.split(':').map(Number);
  const step = (dh: number, dm: number) => { const x = (h * 60 + m + dh * 60 + dm + 1440) % 1440; set({ time: `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}` }); };
  const clock = `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? t('ص', 'AM') : t('م', 'PM')}`;
  return (
    <Screen title={title}>
      <Card>
        <Pressable accessibilityRole="switch" aria-checked={r.on} onPress={async () => {
          if (r.on) return set({ on: false });
          const ok = await askNotify().catch(() => false);
          setAllowed(ok);
          if (ok) { set({ on: true }); say(t('التذكيرات اشتغلت', 'Reminders are on')); } else say(t('الموبايل مانع إشعارات التطبيق', 'Notifications are blocked for this app'));
        }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}><T w="b" style={{ flex: 1 }}>{t('ذكرني بالمذاكرة', 'Remind me to study')}</T><Icon n={r.on ? 'toggle' : 'toggle-outline'} size={40} color={r.on ? c.accent : c.sub} /></Pressable>
        {!allowed ? <T size={14} color={c.warn}>{t('لو رفضت الإذن قبل كده: إعدادات الموبايل، التطبيقات، DevOps Academy، الإشعارات، وفعلها.', 'If you refused before: phone settings, Apps, DevOps Academy, Notifications, and turn them on.')}</T> : null}
      </Card>
      <Card style={{ opacity: r.on ? 1 : 0.6 }}>
        <T w="m">{t('الساعة', 'Time')}</T>
        <Row style={{ justifyContent: 'center' }}><IconBtn n="remove-circle-outline" color={c.accent} label={t('ساعة أقل', 'Hour earlier')} onPress={() => step(-1, 0)} /><T w="b" size={26} center style={{ minWidth: 130 }}>{clock}</T><IconBtn n="add-circle-outline" color={c.accent} label={t('ساعة أكتر', 'Hour later')} onPress={() => step(1, 0)} /></Row>
        <Row style={{ justifyContent: 'center' }}><Btn small kind="plain" title={t('10 دقايق أقل', '10 min earlier')} onPress={() => step(0, -10)} /><Btn small kind="plain" title={t('10 دقايق أكتر', '10 min later')} onPress={() => step(0, 10)} /></Row>
      </Card>
      <Card>
        <Switch k="lesson" name={t('درس اليوم', 'Lesson of the day')} sub={t('بيقولك اسم الدرس اللي في خطتك', 'Names the lesson in your plan')} />
        <Switch k="review" name={t('المراجعة', 'Review')} sub={t('عدد البطاقات اللي ميعادها جه', 'How many cards are due')} />
        <Switch k="open" name={t('الامتحانات والمشاريع', 'Exams and projects')} sub={t('امتحان مرحلة خلصتها، ومشروع بدأته وماكملتوش', 'An exam that is ready and a project you left open')} />
        <Switch k="weekly" name={t('تقرير يوم الجمعة', 'Friday report')} sub={t('بيفتح تقدمك في الأسبوع', 'Opens your week')} />
      </Card>
      <T size={13} color={c.sub}>{t('مفيش تذكير في أيام الراحة، ولا لو وصلت لهدفك. التذكير ممكن يتأخر كام دقيقة لو الموبايل في وضع توفير البطارية.', 'No reminder on days off or once you reach your goal. Battery saving can delay one by a few minutes.')}</T>
    </Screen>);
}
