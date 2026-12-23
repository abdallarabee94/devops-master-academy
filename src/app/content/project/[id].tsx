import { router, useLocalSearchParams } from 'expo-router';
import { projectById, rowId } from '../../../content';
import { built, useDraft, useOwn } from '../../../state/content';
import { useStore } from '../../../state/store';
import { confirm } from '../../../ui/confirm';
import { projectFields } from '../../../ui/contentFields';
import { Form } from '../../../ui/form';
import { Btn, Card, Empty, Screen, T } from '../../../ui/kit';
import { remove } from '../../../ui/contentActions';

export default function EditProject() { const { id } = useLocalSearchParams<{ id: string }>(); return <Editor key={id} param={id} />; }
function Editor({ param }: { param: string }) {
  const { t, theme: { c }, act } = useStore();
  const d = useDraft('project', param);
  const { done } = useOwn();
  if (!d.data) return <Screen title={t('تعديل مشروع', 'Edit project')}><Empty icon="help-circle" title={t('المشروع ده مش موجود', 'Project not found')} body={t('ارجع لإدارة المحتوى.', 'Go back to manage content.')} /></Screen>;
  const mine = built('project', d.id), row = done.find((x) => x.kind === 'project' && x.id === d.id), on = projectById.has(d.id);
  return (
    <Screen title={on ? t('تعديل مشروع', 'Edit project') : t('مشروع جديد', 'New project')}>
      <T size={13} color={c.sub}>{t('بيتحفظ لوحده وأنت بتكتب، ومش هيظهر في المشاريع غير لما تنشره.', 'It saves as you type, and shows in projects once you publish it.')}</T>
      <Card><Form fields={projectFields()} value={d.data} onChange={d.change} /></Card>
      <Btn icon="eye" title={t('راجع قبل النشر', 'Review before publishing')} onPress={async () => { if (!d.saved) d.change(d.data!); if (await d.flush()) router.push({ pathname: '/content/review/[kind]', params: { kind: 'project', id: d.id } }); }} />
      {d.saved ? <Btn small kind="plain" title={t('سيب المسودة دي', 'Drop this draft')} onPress={async () => { if (await confirm(t('تسيب التعديلات اللي ما اتنشرتش؟', 'Drop the changes you did not publish?'), t('اللي منشور قبل كده هيفضل زي ما هو.', 'What is already published stays.'), t('سيبها', 'Drop'), t('لا', 'No')) && await d.drop()) router.back(); }} /> : null}
      {row ? <Btn small kind={mine ? 'soft' : 'bad'} icon={mine ? 'refresh' : 'trash'} title={mine ? t('رجّع المشروع الأصلي', 'Restore the original') : t('امسح المشروع', 'Delete the project')} onPress={async () => { if (await remove({ kind: 'project', id: d.id, built: mine, hidden: row.hidden, act, t })) router.replace('/content'); }} /> : null}
      {mine && on ? <Btn small kind="bad" icon="eye-off" title={t('خبي المشروع', 'Hide the project')} onPress={async () => { if (await confirm(t('تخبي المشروع؟', 'Hide this project?'), String(d.data!.title), t('خبيه', 'Hide'), t('لا', 'No'))) { await d.drop(); if (await act((r) => r.saveContent(rowId('project', d.id), 'project', '{"hidden":true}'))) router.replace('/content'); } }} /> : null}
    </Screen>);
}
