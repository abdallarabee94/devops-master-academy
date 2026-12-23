import { interview, lessons, projects, questionById, stages } from '../content';
import { topicCount, topicsWritten } from '../domain/progress';
import { useStore } from '../state/store';
import { Card, H, Icon, Row, Screen, T } from '../ui/kit';

const next: [string, string][] = [
  ['ترجمة الدروس للإنجليزي', 'Lessons in English'],
  ['DevOps AI Tutor: اخترت تسيبه دلوقتي، ومحتاج خدمة خارجية', 'AI Tutor: left out for now by choice; it needs an outside service'],
  ['المزامنة بين الأجهزة: محتاجة حساب وخدمة سحابية وموافقتك', 'Sync between devices: needs a cloud service and your approval'],
];
export default function Status() {
  const { t, theme: { c } } = useStore();
  const Yes = ({ x }: { x: string }) => <Row style={{ alignItems: 'flex-start' }}><Icon n="checkmark-circle" size={20} color={c.ok} /><T style={{ flex: 1 }}>{x}</T></Row>;
  return (
    <Screen title={t('إيه اللي شغال وإيه اللي جاي', 'What works and what is next')}>
      <H icon="checkmark-done">{t('شغال دلوقتي', 'Works now')}</H>
      <Card>
        <Yes x={t(`${lessons.length} درس كامل، كل درس بـ Lab واختبار`, `${lessons.length} full lessons, each with a lab and a quiz`)} />
        <Yes x={t(`${questionById.size} سؤال، وامتحان لكل مرحلة مكتوبة`, `${questionById.size} questions and an exam for each written stage`)} />
        <Yes x={t('تحديد المستوى، حفظ التقدم، الملاحظات، المفضلة، البحث، مكتبة الأوامر، النسخة الاحتياطية', 'Placement, saved progress, notes, favourites, search, command library, backup')} />
        <Yes x={t('مراجعة متباعدة ببطاقات من دروسك وغلطاتك، وبطاقات تضيفها بنفسك', 'Spaced review cards from your lessons and mistakes, plus your own')} />
        <Yes x={t('خطة يومية وتقويم وأيام راحة، والتذكيرات في نسخة الـ APK', 'Daily plan, calendar and days off; reminders in the APK')} />
        <Yes x={t(`${projects.length} مشروع، و Career & Portfolio، ومؤشر جاهزية محسوب من شغلك`, `${projects.length} projects, portfolio and a readiness score from real work`)} />
        <Yes x={t(`${interview.reduce((n, a) => n + a.items.length, 0)} سؤال مقابلات بإجابات نموذجية، ومقابلة تجريبية بتقيم نفسك فيها، وخطة تحضير`, 'Interview questions with model answers, a self-marked mock interview and a preparation plan')} />
        <Yes x={t('إدارة المحتوى: تضيف وتعدل دروس ومراحل ومشاريع وفيديوهات وأسئلة، وتراجعها قبل النشر، وتستوردها وتصدرها', 'Manage content: add and edit lessons, stages, projects, videos and questions, with review, import and export')} />
        <Yes x={t('نقاط وشارات وتحديات وشهادات إتمام، بتتحفظ PDF', 'Points, badges, challenges and certificates as PDF')} />
        <Yes x={t('صور للملاحظات والـ Labs والمشاريع، وملفات للملاحظات والمشاريع، وتصدير الملاحظات', 'Pictures for notes, labs and projects, files for notes and projects, and notes export')} />
        <Yes x={t('تسمع الدرس بصوت جهازك، لو عليه صوت عربي', 'Listen to a lesson with your device\'s own voice, where it has an Arabic one')} />
        <Yes x={t('نسخة ويب للاب توب بقايمة جانبية واختصارات كيبورد', 'A laptop version in the browser, with a side menu and keyboard shortcuts')} />
        <Yes x={t('كله من غير إنترنت، ما عدا الفيديوهات والروابط الخارجية', 'All offline, except videos and outside links')} />
      </Card>
      <H icon="book">{t('المحتوى المكتوب', 'Written content')}</H>
      <Card>{stages.map((s) => { const w = topicsWritten(s, lessons), n = topicCount(s); return <Row key={s.id}><Icon n={w === n ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={w === n ? c.ok : c.sub} /><T style={{ flex: 1 }} color={w ? c.text : c.sub}>{t(s.ar, s.en)}</T><T size={13} color={c.sub}>{w}/{n}</T></Row>; })}</Card>
      <H icon="construct">{t('لسه ما اتعملش', 'Not built yet')}</H>
      <Card>{next.map(([a, e]) => <Row key={e} style={{ alignItems: 'flex-start' }}><Icon n="ellipse-outline" size={18} color={c.sub} /><T style={{ flex: 1 }} color={c.sub}>{t(a, e)}</T></Row>)}</Card>
    </Screen>);
}
