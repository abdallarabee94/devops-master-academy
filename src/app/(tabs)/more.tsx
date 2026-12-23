import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { projects } from '../../content';
import { useStore } from '../../state/store';
import { Grid } from '../../ui/wide';
import { Card, Icon, Row, Screen, T, type IconName } from '../../ui/kit';

export default function More() {
  const { theme: { c }, t, rtl } = useStore();
  const items: [IconName, string, string, Href][] = [
    ['calendar', t('خطتي والتقويم', 'My plan and calendar'), t('شغل كل يوم، وأيام الراحة، والتذكيرات', 'Each day, days off and reminders'), '/plan'],
    ['albums', t('المراجعة والبطاقات', 'Review cards'), t('مراجعة متباعدة للمصطلحات والأوامر وغلطاتك', 'Spaced review of terms, commands and mistakes'), '/review'],
    ['rocket', t('المشاريع العملية', 'Projects'), t(`${projects.length} مشروع من مبتدئ لمتقدم`, `${projects.length} projects from beginner to advanced`), '/projects'],
    ['briefcase', 'Career & Portfolio', t('جاهزيتك للشغل، والمهارات، ومشاريعك', 'Job readiness, skills and your work'), '/career'],
    ['chatbubbles', t('المقابلات', 'Interviews'), t('أسئلة بإجابات نموذجية، ومقابلة تجريبية، وخطة تحضير', 'Questions with model answers, mock interviews and a plan'), '/interview'],
    ['trophy', t('الإنجازات والشهادات', 'Achievements'), t('النقاط والشارات والتحديات', 'Points, badges and challenges'), '/achievements'],
    ['search', t('بحث', 'Search'), t('في الدروس والأوامر والمصطلحات والفيديوهات وملاحظاتك', 'Lessons, commands, terms, videos and notes'), '/search'],
    ['terminal', t('مكتبة الأوامر والمصطلحات', 'Commands and terms'), t('كل أمر بشرحه وبضغطة تنسخه', 'Every command, explained and ready to copy'), '/library'],
    ['document-text', t('ملاحظاتي', 'My notes'), t('كل ملاحظاتك في مكان واحد', 'All your notes in one place'), '/notes'],
    ['star', t('المفضلة', 'Favourites'), t('الدروس والفيديوهات والأوامر اللي حفظتها', 'Saved lessons, videos and commands'), '/favorites'],
    ['speedometer', t('تحديد المستوى', 'Placement test'), t('التقرير، أو تعيد الاختبار', 'Your report, or take it again'), '/placement'],
    ['create', t('إدارة المحتوى', 'Manage content'), t('ضيف وعدل دروس ومراحل ومشاريع، ومعاها استيراد وتصدير', 'Add and edit lessons, stages and projects'), '/content'],
    ['settings', t('الإعدادات والنسخة الاحتياطية', 'Settings and backup'), t('الشكل والخط ودرجة النجاح ونقل بياناتك', 'Look, font, pass mark and moving your data'), '/settings'],
    ['construct', t('إيه اللي شغال وإيه اللي جاي', 'What works and what is next'), t('بصراحة وبالتفصيل', 'The honest list'), '/status'],
  ];
  return <Screen title={t('المزيد', 'More')} back={false} grid><Grid min={340}>{items.map(([i, a, b, h]) => <Card key={a} onPress={() => router.push(h)}><Row><View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}><Icon n={i} color={c.accent} /></View><View style={{ flex: 1 }}><T w="b">{a}</T><T size={13} color={c.sub}>{b}</T></View><Icon n={rtl ? 'chevron-back' : 'chevron-forward'} size={18} color={c.sub} /></Row></Card>)}</Grid></Screen>;
}
