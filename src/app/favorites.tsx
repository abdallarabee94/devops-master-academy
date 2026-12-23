import { router } from 'expo-router';
import { lessonById, lessons } from '../content';
import { allCommands } from '../content/search';
import { useStore } from '../state/store';
import { Card, CodeBlock, Empty, Icon, IconBtn, Rich, Row, Screen, T } from '../ui/kit';

export default function Favorites() {
  const { t, snap, act, theme: { c } } = useStore();
  const rows = snap.favorites.map((f) => {
    const star = <IconBtn n="star" size={20} color={c.warn} label={t('شيل من المفضلة', 'Remove')} onPress={() => void act((r) => r.toggleFavorite(f.kind, f.ref_id, false))} />;
    if (f.kind === 'lesson') { const l = lessonById.get(f.ref_id); return l && <Card key={f.kind + f.ref_id} onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: l.id } })}><Row><Icon n="book" color={c.accent} /><T w="b" style={{ flex: 1 }}>{t(l.title, l.en)}</T>{star}</Row></Card>; }
    if (f.kind === 'video') { const l = lessons.find((x) => x.videos.some((v) => v.id === f.ref_id)); const v = l?.videos.find((x) => x.id === f.ref_id); return l && v && <Card key={f.kind + f.ref_id} onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: l.id, part: 'video' } })}><Row><Icon n="videocam" color={c.accent} /><T w="b" style={{ flex: 1 }}>{v.title}</T>{star}</Row><T size={13} color={c.sub}>{v.channel}</T></Card>; }
    const x = allCommands().find((k) => `${k.lesson.id}|${k.c}` === f.ref_id);
    return x && <Card key={f.kind + f.ref_id}><Row><Icon n="terminal" color={c.accent} /><T w="b" style={{ flex: 1 }}>{x.c}</T>{star}</Row><CodeBlock code={x.ex ?? x.c} /><Rich md={x.d} size={15} /></Card>;
  }).filter(Boolean);
  return <Screen title={t('المفضلة', 'Favourites')}>{rows.length ? rows : <Empty icon="star-outline" title={t('لسه مفيش حاجة هنا', 'Nothing here yet')} body={t('دوس على النجمة في أي درس أو فيديو أو أمر.', 'Tap the star on a lesson, video or command.')} />}</Screen>;
}
