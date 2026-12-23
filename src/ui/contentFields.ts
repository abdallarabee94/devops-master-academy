import { stages } from '../content';
import type { Field, Rec } from './form';

const s = (x: unknown) => (typeof x === 'string' ? x : '');
const level: Field = { k: 'level', ar: 'الصعوبة', en: 'Difficulty', kind: 'pick', options: [[1, 'سهل', 'Easy'], [2, 'متوسط', 'Medium'], [3, 'صعب', 'Hard']] };
const tier: [string, string, string][] = [['beginner', 'مبتدئ', 'Beginner'], ['intermediate', 'متوسط', 'Intermediate'], ['advanced', 'متقدم', 'Advanced']];
const perLine: [string, string] = ['سطر لكل واحدة', 'One on each line'];
const mistakes: Field = { k: 'mistakes', ar: 'أخطاء شائعة', en: 'Common mistakes', kind: 'list', one: ['غلطة', 'a mistake'], name: (x) => s(x.m), blank: () => ({ m: '', fix: '' }), item: [{ k: 'm', ar: 'الغلط', en: 'Mistake', kind: 'text' }, { k: 'fix', ar: 'الصح', en: 'Fix', kind: 'text' }] };
const choice = (x: Rec) => ['mcq', 'code', 'bug', 'scenario'].includes(s(x.kind) || 'mcq');

/** The parts of the lesson editor, in the order a person writes a lesson. */
export const lessonParts = (d: Rec, own: boolean): { id: string; ar: string; en: string; count?: number; fields: Field[] }[] => {
  const st = stages.find((x) => x.id === d.stage), n = (k: string) => (Array.isArray(d[k]) ? (d[k] as unknown[]).length : 0), steps = (d.lab as Rec | undefined)?.steps;
  return [
    { id: 'main', ar: 'الأساسيات', en: 'Basics', fields: [
      { k: 'title', ar: 'عنوان الدرس', en: 'Title', kind: 'line' },
      { k: 'en', ar: 'العنوان بالإنجليزي (اختياري)', en: 'English title (optional)', kind: 'line' },
      // A lesson of the app stays in its stage, because the other lessons refer to its number.
      ...(own ? [{ k: 'stage', ar: 'المرحلة', en: 'Stage', kind: 'pick', options: stages.map((x) => [x.id, x.ar, x.en]) } as Field,
        ...(st && st.courses.length > 1 ? [{ k: 'course', ar: 'الكورس', en: 'Course', kind: 'pick', options: st.courses.map((c) => [c.id, c.ar, c.en]) } as Field] : []),
        { k: 'topics', ar: 'المواضيع (اختياري)', en: 'Topics (optional)', kind: 'lines', hint: perLine } as Field] : []),
      { k: 'level', ar: 'المستوى', en: 'Level', kind: 'pick', options: tier },
      { k: 'minutes', ar: 'مدة القراية بالدقايق', en: 'Reading minutes', kind: 'num' },
    ] },
    { id: 'read', ar: 'الشرح', en: 'Explanation', count: n('sections'), fields: [
      { k: 'objectives', ar: 'هتتعلم إيه', en: 'You will learn', kind: 'lines', hint: perLine },
      { k: 'simple', ar: 'ببساطة', en: 'In simple words', kind: 'text', hint: ['‏**كلمة** بتبقى تقيلة، و `أمر` بيبقى كود، و "- " في أول السطر بتعمل قايمة', '**word** is bold, `word` is code, "- " starts a list'] },
      { k: 'why', ar: 'ليه محتاجينه', en: 'Why', kind: 'text' }, { k: 'where', ar: 'بيتستخدم فين في الشغل', en: 'Where at work', kind: 'text' }, { k: 'example', ar: 'مثال من الواقع', en: 'A real example', kind: 'text' },
      { k: 'sections', ar: 'أجزاء الشرح', en: 'Sections', kind: 'list', one: ['جزء', 'a section'], name: (x) => s(x.h), blank: () => ({ h: '', md: '' }), item: [{ k: 'h', ar: 'العنوان', en: 'Heading', kind: 'line' }, { k: 'md', ar: 'الكلام', en: 'Text', kind: 'text' }, { k: 'diagram', ar: 'رسم توضيحي', en: 'Drawing', kind: 'diagram' }] },
    ] },
    { id: 'videos', ar: 'الفيديوهات', en: 'Videos', count: n('videos'), fields: [{ k: 'videos', ar: 'فيديوهات YouTube', en: 'YouTube videos', kind: 'list', one: ['فيديو', 'a video'], name: (x) => s(x.title) || s(x.id), blank: () => ({ id: '', title: '', channel: '', lang: 'ar', level: 1, about: '' }), item: [
      { k: 'id', ar: 'رابط الفيديو', en: 'Video link', kind: 'code', hint: ['زي https://youtu.be/... أو رابط الصفحة كله', 'Like https://youtu.be/... or the whole page address'] }, { k: 'title', ar: 'اسم الفيديو', en: 'Name', kind: 'line' }, { k: 'channel', ar: 'القناة', en: 'Channel', kind: 'line' },
      { k: 'lang', ar: 'اللغة', en: 'Language', kind: 'pick', options: [['ar', 'عربي', 'Arabic'], ['en', 'إنجليزي', 'English']] }, { k: 'level', ar: 'المستوى', en: 'Level', kind: 'pick', options: [[1, 'مبتدئ', 'Beginner'], [2, 'متوسط', 'Intermediate'], [3, 'متقدم', 'Advanced']] }, { k: 'about', ar: 'بيشرح إيه', en: 'About', kind: 'line' }] }] },
    { id: 'commands', ar: 'الأوامر', en: 'Commands', count: n('commands'), fields: [{ k: 'commands', ar: 'أوامر الدرس', en: 'Commands', kind: 'list', one: ['أمر', 'a command'], name: (x) => s(x.c), blank: () => ({ c: '', d: '' }), item: [{ k: 'c', ar: 'الأمر', en: 'Command', kind: 'code' }, { k: 'd', ar: 'بيعمل إيه', en: 'What it does', kind: 'text' }, { k: 'ex', ar: 'مثال كامل (اختياري)', en: 'Full example (optional)', kind: 'code' }] }] },
    { id: 'lab', ar: 'الـ Lab', en: 'Lab', count: Array.isArray(steps) ? steps.length : 0, fields: [{ k: 'lab', ar: 'التطبيق العملي', en: 'Practice', kind: 'group', item: [
      { k: 'title', ar: 'اسم الـ Lab', en: 'Lab name', kind: 'line' }, { k: 'goal', ar: 'الهدف', en: 'Goal', kind: 'text' }, { k: 'tools', ar: 'الأدوات', en: 'Tools', kind: 'lines', hint: perLine }, { k: 'minutes', ar: 'المدة بالدقايق', en: 'Minutes', kind: 'num' },
      { k: 'steps', ar: 'الخطوات', en: 'Steps', kind: 'list', one: ['خطوة', 'a step'], name: (x) => s(x.do) || s(x.cmd), blank: () => ({ do: '', cmd: '', explain: '', expect: '' }), item: [{ k: 'do', ar: 'المطلوب', en: 'What to do', kind: 'text' }, { k: 'cmd', ar: 'الأمر (اختياري)', en: 'Command (optional)', kind: 'code' }, { k: 'explain', ar: 'شرح الأمر', en: 'Explanation', kind: 'text' }, { k: 'expect', ar: 'المفروض تشوف', en: 'You should see', kind: 'text' }] },
      { k: 'verify', ar: 'تتأكد إزاي إنه صح', en: 'How to check the result', kind: 'text' },
      { k: 'troubleshooting', ar: 'لو حاجة ما اشتغلتش', en: 'If something fails', kind: 'list', one: ['مشكلة وحلها', 'a problem'], name: (x) => s(x.p), blank: () => ({ p: '', s: '' }), item: [{ k: 'p', ar: 'المشكلة', en: 'Problem', kind: 'text' }, { k: 's', ar: 'الحل', en: 'Fix', kind: 'text' }] },
      { k: 'extra', ar: 'تحدي إضافي', en: 'Extra challenge', kind: 'text' }, { k: 'cleanup', ar: 'التنضيف بعد ما تخلص', en: 'Clean up', kind: 'text' }, { k: 'cost', ar: 'التكلفة لو على Cloud، وإزاي تمسح كل حاجة', en: 'Cost on a cloud account, and how to delete everything', kind: 'text' }] }] },
    { id: 'quiz', ar: 'الأسئلة', en: 'Questions', count: n('quiz'), fields: [{ k: 'quiz', ar: 'أسئلة الاختبار', en: 'Quiz questions', kind: 'list', one: ['سؤال', 'a question'], name: (x) => s(x.q), blank: () => ({ kind: 'mcq', level: 1, q: '', options: ['', '', ''], explain: '' }), item: [
      { k: 'kind', ar: 'النوع', en: 'Type', kind: 'pick', options: [['mcq', 'اختيارات', 'Choices'], ['tf', 'صح وغلط', 'True or false'], ['fill', 'اكتب الإجابة', 'Type the answer'], ['command', 'اكتب الأمر', 'Type the command'], ['order', 'رتب', 'Put in order'], ['code', 'كود', 'Code'], ['bug', 'طلع الغلطة', 'Find the bug'], ['scenario', 'موقف', 'Scenario']] },
      { k: 'q', ar: 'السؤال', en: 'Question', kind: 'text' }, { k: 'code', ar: 'كود مع السؤال (اختياري)', en: 'Code (optional)', kind: 'code', show: (x) => choice(x) || x.kind === 'tf' },
      { k: 'options', ar: 'الاختيارات', en: 'Choices', kind: 'lines', show: choice, hint: ['أول سطر هو الإجابة الصح. الترتيب بيتلخبط لوحده في الاختبار', 'The first line is the right one. They are shuffled in the quiz'] },
      { k: 'answer', ar: 'الإجابة', en: 'Answer', kind: 'pick', options: [[true, 'صح', 'True'], [false, 'غلط', 'False']], show: (x) => x.kind === 'tf' },
      { k: 'accept', ar: 'الإجابات المقبولة', en: 'Accepted answers', kind: 'lines', show: (x) => x.kind === 'fill' || x.kind === 'command', hint: perLine }, { k: 'items', ar: 'العناصر بالترتيب الصح', en: 'Items in the right order', kind: 'lines', show: (x) => x.kind === 'order', hint: perLine },
      { k: 'explain', ar: 'ليه دي الإجابة', en: 'Why', kind: 'text' }, level] }] },
    { id: 'end', ar: 'الملخص والمصطلحات والتمرين', en: 'Summary, terms and exercise', count: n('summary') + n('terms'), fields: [
      { k: 'summary', ar: 'الملخص', en: 'Summary', kind: 'lines', hint: perLine }, mistakes,
      { k: 'terms', ar: 'المصطلحات', en: 'Terms', kind: 'list', one: ['مصطلح', 'a term'], name: (x) => s(x.t), blank: () => ({ t: '', ar: '' }), item: [{ k: 't', ar: 'المصطلح', en: 'Term', kind: 'line' }, { k: 'ar', ar: 'معناه', en: 'Meaning', kind: 'text' }] },
      { k: 'exercise', ar: 'تمرين', en: 'Exercise', kind: 'group', item: [{ k: 'q', ar: 'المطلوب', en: 'Task', kind: 'text' }, { k: 'hint', ar: 'تلميح (اختياري)', en: 'Hint (optional)', kind: 'text' }, { k: 'answer', ar: 'الحل', en: 'Answer', kind: 'text' }] },
      { k: 'sources', ar: 'مصادر', en: 'Sources', kind: 'list', one: ['مصدر', 'a source'], name: (x) => s(x.t) || s(x.url), blank: () => ({ t: '', url: '' }), item: [{ k: 't', ar: 'الاسم', en: 'Name', kind: 'line' }, { k: 'url', ar: 'الرابط', en: 'Link', kind: 'code' }] }] },
  ];
};
export const projectFields = (): Field[] => [
  { k: 'title', ar: 'اسم المشروع', en: 'Name', kind: 'line' }, { k: 'en', ar: 'الاسم بالإنجليزي (اختياري)', en: 'English name (optional)', kind: 'line' },
  { k: 'tier', ar: 'المستوى', en: 'Level', kind: 'pick', options: tier }, { k: 'stages', ar: 'المراحل اللي بيطبقها', en: 'Stages it practises', kind: 'many', options: stages.map((x) => [x.id, x.ar, x.en]) }, { k: 'hours', ar: 'محتاج كام ساعة', en: 'Hours', kind: 'num' },
  { k: 'paid', ar: 'ممكن يكلف فلوس؟', en: 'Can it cost money?', kind: 'pick', options: [[false, 'لأ', 'No'], [true, 'أيوه، هيظهر تحذير', 'Yes, show a warning']] },
  { k: 'desc', ar: 'الوصف', en: 'Description', kind: 'text' }, { k: 'goal', ar: 'الهدف', en: 'Goal', kind: 'text' }, { k: 'needs', ar: 'محتاج إيه الأول', en: 'Before you start', kind: 'lines', hint: perLine }, { k: 'tools', ar: 'الأدوات', en: 'Tools', kind: 'lines', hint: perLine }, { k: 'repo', ar: 'اسم مقترح للـ Repository', en: 'Suggested repository name', kind: 'code' },
  { k: 'steps', ar: 'الخطوات', en: 'Steps', kind: 'list', one: ['خطوة', 'a step'], name: (x) => s(x.do), blank: () => ({ do: '' }), item: [{ k: 'do', ar: 'المطلوب', en: 'What to do', kind: 'text' }, { k: 'cmd', ar: 'أمر (اختياري)', en: 'Command (optional)', kind: 'code' }] },
  { k: 'expect', ar: 'النتايج المتوقعة', en: 'Expected results', kind: 'lines', hint: perLine }, { k: 'rubric', ar: 'بنود التقييم', en: 'Assessment points', kind: 'lines', hint: perLine }, mistakes];
export const stageFields: Field[] = [
  { k: 'ar', ar: 'اسم المرحلة', en: 'Name', kind: 'line' }, { k: 'en', ar: 'الاسم بالإنجليزي (اختياري)', en: 'English name (optional)', kind: 'line' }, { k: 'desc', ar: 'وصف قصير', en: 'Short description', kind: 'text' }, { k: 'hours', ar: 'محتاجة كام ساعة', en: 'Hours', kind: 'num' },
  { k: 'courses', ar: 'الكورسات جوه المرحلة', en: 'Courses in the stage', kind: 'list', one: ['كورس', 'a course'], name: (x) => s(x.ar), blank: () => ({ ar: '', en: '' }), item: [{ k: 'ar', ar: 'اسم الكورس', en: 'Name', kind: 'line' }, { k: 'en', ar: 'بالإنجليزي (اختياري)', en: 'English (optional)', kind: 'line' }], hint: ['لو المرحلة قايمة دروس واحدة، سيبها فاضية', 'Leave it empty when the stage is one list of lessons'] }];
