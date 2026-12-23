import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { lessonsOf, stageById } from '../../../content';
import { built, useDraft, useOwn } from '../../../state/content';
import { useStore } from '../../../state/store';
import { stageFields } from '../../../ui/contentFields';
import { Fold, Form } from '../../../ui/form';
import { Btn, Card, Chip, Empty, H, Icon, Row, Screen, T } from '../../../ui/kit';
import { remove } from '../../../ui/contentActions';

export default function EditStage() { const { id } = useLocalSearchParams<{ id: string }>(); return <Editor key={id} param={id} />; }
function Editor({ param }: { param: string }) {
  const { t, theme: { c }, act } = useStore();
  const d = useDraft('stage', param);
  const { done } = useOwn();
  if (!d.data) return <Screen title={t('المرحلة', 'Stage')}><Empty icon="help-circle" title={t('المرحلة دي مش موجودة', 'Stage not found')} body={t('ارجع لإدارة المحتوى.', 'Go back to manage content.')} /></Screen>;
  const st = stageById.get(d.id), mine = built('stage', d.id), row = done.find((x) => x.kind === 'stage' && x.id === d.id);
  const form = <><Form fields={stageFields} value={d.data} onChange={d.change} /><Btn small icon="eye" title={t('راجع قبل النشر', 'Review before publishing')} onPress={async () => { if (!d.saved) d.change(d.data!); if (await d.flush()) router.push({ pathname: '/content/review/[kind]', params: { kind: 'stage', id: d.id } }); }} />
    {d.saved ? <Btn small kind="plain" title={t('سيب المسودة دي', 'Drop this draft')} onPress={async () => { if (await d.drop()) router.back(); }} /> : null}</>;
  return (
    <Screen title={st ? t(st.ar, st.en) : t('مرحلة جديدة', 'New stage')}>
      {st ? <Fold open={d.saved} title={t('بيانات المرحلة والكورسات', 'Stage details and courses')}>{form}</Fold> : <Card>{form}</Card>}
      {st ? <><H icon="book">{t('الدروس', 'Lessons')}</H>
        <Btn small kind="soft" icon="add" title={t('درس جديد هنا', 'New lesson here')} onPress={() => router.push({ pathname: '/content/lesson/[id]', params: { id: 'new', stage: st.id } })} />
        {lessonsOf(st.id).map((l) => <Card key={l.id} onPress={() => router.push({ pathname: '/content/lesson/[id]', params: { id: l.id } })}><Row><T w="b" color={c.accent}>{l.n}</T><View style={{ flex: 1 }}><T>{t(l.title, l.en)}</T></View>{l.own ? <Chip title={t('من عندك', 'Yours')} /> : l.edited ? <Chip title={t('معدّل', 'Edited')} /> : null}<Icon n="create-outline" size={18} color={c.sub} /></Row></Card>)}</> : null}
      {row ? <Btn small kind={mine ? 'soft' : 'bad'} icon={mine ? 'refresh' : 'trash'} title={mine ? t('رجّع بيانات المرحلة الأصلية', 'Restore the original details') : t('امسح المرحلة', 'Delete the stage')} onPress={async () => { if (await remove({ kind: 'stage', id: d.id, built: mine, act, t })) router.replace('/content'); }} /> : null}
    </Screen>);
}
