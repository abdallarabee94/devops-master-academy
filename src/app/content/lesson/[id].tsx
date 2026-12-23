import { router, useLocalSearchParams } from 'expo-router';
import { lessonById, rowId } from '../../../content';
import { built, useDraft, useOwn } from '../../../state/content';
import { useStore } from '../../../state/store';
import { confirm } from '../../../ui/confirm';
import { lessonParts } from '../../../ui/contentFields';
import { Fold, Form, type Rec } from '../../../ui/form';
import { Btn, Card, Empty, Screen, T } from '../../../ui/kit';
import { remove } from '../../../ui/contentActions';

export default function EditLesson() {
  const q = useLocalSearchParams<{ id: string; stage?: string }>();
  return <Editor key={q.id} param={q.id} stage={q.stage} />;
}
function Editor({ param, stage }: { param: string; stage?: string }) {
  const { t, theme: { c }, act } = useStore();
  const d = useDraft('lesson', param, stage ? { stage } : undefined);
  const { done } = useOwn();
  if (!d.data) return <Screen title={t('تعديل درس', 'Edit lesson')}><Empty icon="help-circle" title={t('الدرس ده مش موجود', 'Lesson not found')} body={t('ارجع لإدارة المحتوى.', 'Go back to manage content.')} /></Screen>;
  const mine = built('lesson', d.id), row = done.find((x) => x.kind === 'lesson' && x.id === d.id), on = lessonById.has(d.id);
  const review = async () => { if (!d.saved) d.change(d.data!); if (await d.flush()) router.push({ pathname: '/content/review/[kind]', params: { kind: 'lesson', id: d.id } }); };
  // Choosing another stage also moves the lesson to that stage's first course.
  const change = (x: Rec) => d.change(x.stage !== d.data!.stage ? { ...x, course: undefined } : x);
  return (
    <Screen title={on ? t('تعديل درس', 'Edit lesson') : t('درس جديد', 'New lesson')}>
      <T size={13} color={c.sub}>{mine ? t('ده درس من التطبيق. تعديلك بيظهر عندك بس، وتقدر ترجع الأصل في أي وقت.', 'This lesson came with the app. Your changes show only here, and the original can always come back.') : t('المهم العنوان، وشرح أو فيديو. الباقي اختياري.', 'It needs a title, and some text or a video. The rest is optional.')} {t('بيتحفظ لوحده وأنت بتكتب.', 'It saves as you type.')}</T>
      {lessonParts(d.data, !mine).map((p, i) => <Fold key={p.id} open={i === 0} title={t(p.ar, p.en)} note={p.count === undefined ? undefined : p.count ? t(`فيه ${p.count}`, String(p.count)) : t('فاضي', 'Empty')}><Form fields={p.fields} value={d.data!} onChange={change} /></Fold>)}
      <Btn icon="eye" title={t('راجع قبل النشر', 'Review before publishing')} onPress={() => void review()} />
      {d.saved ? <Btn small kind="plain" title={t('سيب المسودة دي', 'Drop this draft')} onPress={async () => { if (await confirm(t('تسيب التعديلات اللي ما اتنشرتش؟', 'Drop the changes you did not publish?'), t('اللي منشور قبل كده هيفضل زي ما هو.', 'What is already published stays.'), t('سيبها', 'Drop'), t('لا', 'No')) && await d.drop()) router.back(); }} /> : null}
      {row ? <Card><Btn small kind={mine ? 'soft' : 'bad'} icon={mine ? 'refresh' : 'trash'} title={mine ? t('رجّع الدرس الأصلي', 'Restore the original lesson') : t('امسح الدرس', 'Delete the lesson')} onPress={async () => { if (await remove({ kind: 'lesson', id: d.id, built: mine, hidden: row.hidden, act, t })) router.replace('/content'); }} /></Card> : null}
      {mine && on ? <Card><T size={13} color={c.sub}>{t('مش محتاج الدرس ده؟ خبيه من المسار، وتقدر ترجعه من إدارة المحتوى.', 'Not needed? Hide it from the path. It can come back from manage content.')}</T><Btn small kind="bad" icon="eye-off" title={t('خبي الدرس', 'Hide the lesson')} onPress={async () => { if (await confirm(t('تخبي الدرس؟', 'Hide this lesson?'), String(d.data!.title), t('خبيه', 'Hide'), t('لا', 'No'))) { await d.drop(); if (await act((r) => r.saveContent(rowId('lesson', d.id), 'lesson', '{"hidden":true}'))) router.replace('/content'); } }} /></Card> : null}
    </Screen>);
}
