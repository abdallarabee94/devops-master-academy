import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { lessons, rowId, stages } from '../../content';
import { canShare, saveText, shareText } from '../../native/files';
import { check, kindName, packAll, titleOf, useOwn, type Kind } from '../../state/content';
import { publish, remove } from '../../ui/contentActions';
import { useStore } from '../../state/store';
import { confirm } from '../../ui/confirm';
import { Btn, Card, Chip, Empty, H, Icon, IconBtn, Row, Screen, T, type IconName } from '../../ui/kit';

const icon: Record<Kind, IconName> = { lesson: 'book', stage: 'map', project: 'rocket' };
export default function Content() {
  const { t, theme: { c }, act, say } = useStore();
  const { drafts, done } = useOwn();
  const [busy, setBusy] = useState(false);
  const go = (kind: Kind, id: string) => router.push({ pathname: kind === 'lesson' ? '/content/lesson/[id]' : kind === 'stage' ? '/content/stage/[id]' : '/content/project/[id]', params: { id } });
  const name = `devops-academy-content-${new Date().toISOString().slice(0, 10)}.json`;
  const out = async (share: boolean) => { setBusy(true); try { if (share) await shareText(name, 'application/json', packAll(done)); else if (await saveText(name, 'application/json', packAll(done))) say(t('الملف اتحفظ', 'File saved')); } catch (e) { say(String((e as Error).message)); } setBusy(false); };
  const all = async () => {
    setBusy(true); let n = 0;
    // Stages first: a lesson can only be published into a stage that is there.
    for (const d of [...drafts].sort((a, b) => Number(b.kind === 'stage') - Number(a.kind === 'stage'))) if (!check(d.kind, d.id, d.data).problems.some((p) => p.stop) && await publish(act, d.kind, d.id, d.data)) n++;
    say(n === drafts.length ? t('كله اتنشر', 'All published') : t(`اتنشر ${n} من ${drafts.length}. الباقي ناقصه حاجة`, `${n} of ${drafts.length} published. The rest need something`)); setBusy(false);
  };
  const add: [IconName, string, string, Href][] = [
    ['book', t('درس جديد', 'New lesson'), t('شرح أو فيديو، ومعاه Lab وأسئلة لو تحب', 'Text or a video, with a lab and questions if you like'), '/content/lesson/new'],
    ['rocket', t('مشروع جديد', 'New project'), t('خطوات وبنود تقييم', 'Steps and assessment points'), '/content/project/new'],
    ['map', t('مرحلة جديدة', 'New stage'), t('لتقنية مش موجودة في المسار', 'For a technology the path does not have'), '/content/stage/new'],
    ['sparkles', t('استيراد، أو درس من AI', 'Import, or a lesson from AI'), t('من ملف أو نص، ومعاه طلب جاهز تنسخه لأي AI بتستخدمه', 'From a file or text, with a ready request for any AI chat'), '/content/import']];
  return (
    <Screen title={t('إدارة المحتوى', 'Manage content')}>
      <T color={c.sub}>{t('ضيف وعدل براحتك من غير ما تستنى تحديث. اللي بتكتبه بيفضل مسودة لحد ما تراجعه وتنشره، وتقدمك القديم مبيتأثرش.', 'Add and change anything without waiting for an update. It stays a draft until you review and publish it.')}</T>
      {add.map(([i, a, b, h]) => <Card key={a} onPress={() => router.push(h)}><Row><Icon n={i} color={c.accent} /><View style={{ flex: 1 }}><T w="b">{a}</T><T size={13} color={c.sub}>{b}</T></View><Icon n="add-circle" color={c.accent} /></Row></Card>)}
      {drafts.length ? <><H icon="create">{t('مسودات مستنية مراجعتك', 'Drafts to review')}</H>
        {drafts.map((d) => <Card key={d.kind + d.id} onPress={() => router.push({ pathname: '/content/review/[kind]', params: { kind: d.kind, id: d.id } })}><Row><Icon n={icon[d.kind]} color={c.warn} /><View style={{ flex: 1 }}><T w="m">{titleOf(d.kind, d.data) || t('من غير عنوان', 'Untitled')}</T><T size={12} color={c.sub}>{kindName(d.kind, t)}</T></View>
          <IconBtn n="trash-outline" size={20} color={c.bad} label={t('امسح المسودة', 'Delete draft')} onPress={async () => { if (await confirm(t('تمسح المسودة؟', 'Delete this draft?'), titleOf(d.kind, d.data), t('امسح', 'Delete'), t('لا', 'No'))) void act((r) => r.deleteContent(rowId(d.kind, d.id, true))); }} /></Row></Card>)}
        {drafts.length > 1 ? <Btn small kind="soft" icon="checkmark-done" disabled={busy} title={t('انشر كل الجاهز منهم', 'Publish all that are ready')} onPress={() => void all()} /> : null}</> : null}
      <H icon="person">{t('اللي ضفته أو عدلته', 'Added or changed by you')}</H>
      {done.length ? done.map((d) => <Card key={d.kind + d.id}><Row><Icon n={icon[d.kind]} color={c.accent} /><View style={{ flex: 1, gap: 4 }}><T w="m">{titleOf(d.kind, d.hidden ? undefined : d.data) || d.id}</T><Row style={{ gap: 6 }}><Chip title={kindName(d.kind, t)} /><Chip title={d.hidden ? t('مخفي', 'Hidden') : d.built ? t('معدّل', 'Edited') : t('من عندك', 'Yours')} /></Row></View>
        {d.hidden ? null : <IconBtn n="create-outline" size={20} color={c.accent} label={t('عدّل', 'Edit')} onPress={() => go(d.kind, d.id)} />}
        <IconBtn n={d.built ? 'refresh' : 'trash-outline'} size={20} color={d.built ? c.accent : c.bad} label={d.built ? t('رجّع الأصل', 'Restore the original') : t('امسح', 'Delete')} onPress={() => void remove({ ...d, act, t })} /></Row></Card>)
        : <Empty icon="document" title={t('لسه مفيش', 'Nothing yet')} body={t('ابدأ بدرس جديد من فوق، أو افتح أي درس ودوس على القلم.', 'Start a lesson above, or open any lesson and press the pen.')} />}
      {done.length ? <Card><T w="b">{t('نقل محتواك لجهاز تاني', 'Move your content to another device')}</T><T size={13} color={c.sub}>{t('الملف فيه اللي نشرته بس، من غير تقدمك. والنسخة الاحتياطية من الإعدادات بتشيل الاتنين.', 'The file holds what you published, without your progress. A backup from settings holds both.')}</T>
        <Row style={{ flexWrap: 'wrap' }}><Btn small kind="soft" icon="save" disabled={busy} title={t('صدّر ملف', 'Export a file')} onPress={() => void out(false)} />{canShare ? <Btn small kind="soft" icon="share" disabled={busy} title={t('ابعته', 'Share')} onPress={() => void out(true)} /> : null}</Row></Card> : null}
      <H icon="map">{t('كل المراحل ودروسها', 'All stages and lessons')}</H>
      {stages.map((s) => <Card key={s.id} onPress={() => go('stage', s.id)}><Row><T w="b" color={c.accent}>{s.n}</T><T style={{ flex: 1 }}>{t(s.ar, s.en)}</T><T size={13} color={c.sub}>{lessons.filter((l) => l.stage === s.id).length}</T><Icon n="create-outline" size={18} color={c.sub} /></Row></Card>)}
    </Screen>);
}
