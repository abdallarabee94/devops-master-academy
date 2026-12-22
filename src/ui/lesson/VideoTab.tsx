import { useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';
import type { Lesson } from '../../content/types';
import { partDone } from '../../domain/progress';
import { openLink } from '../../native/links';
import { duration } from '../../state/derived';
import { useStore } from '../../state/store';
import { Btn, Card, Chip, Empty, H, Icon, IconBtn, Row, T } from '../kit';
import { youtubeId } from '../text';
import { useInputStyle } from './NotesTab';
import { Player } from './Player';

interface V { id: string; title: string; channel?: string; lang?: 'ar' | 'en'; level?: 1 | 2 | 3; about?: string; duration?: string; start?: number; own?: number }
const clock = (s: number) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].filter((x, i) => i || x).map((x, i) => (i ? String(x).padStart(2, '0') : x)).join(':');
export function VideoTab({ l, next, onPlaying }: { l: Lesson; next: () => void; onPlaying: (on: boolean) => void }) {
  const { theme: { c }, t, act, snap, say } = useStore();
  const st = useInputStyle();
  const [play, setPlay] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [link, setLink] = useState(''), [title, setTitle] = useState('');
  const list: V[] = [...l.videos, ...snap.userVideos.filter((v) => v.lesson_id === l.id).map((v) => ({ id: v.video_id, title: v.title, own: v.id }))];
  const done = partDone(snap.progress.get(l.id), 'video');
  // One long video can serve several lessons, each from its own chapter, so progress is kept per lesson there.
  const keyOf = (v: V) => (v.start ? `${v.id}@${l.id}` : v.id);
  const finish = (id: string, on: boolean) => act(async (r) => { await r.setVideoDone(id, on); if (on) await r.completePart(l.id, 'video'); });
  const openYt = (v: V, sec: number) => openLink(`https://www.youtube.com/watch?v=${v.id}${sec > 0 ? `&t=${sec}s` : ''}`).catch(() => say(t('ما قدرتش أفتح YouTube', 'Could not open YouTube')));
  return (
    <>
      <T size={14} color={c.sub}>{t('الفيديوهات من YouTube ومحتاجة إنترنت. أصحابها قنواتها، والتطبيق بيشغلها بمشغل YouTube الرسمي.', 'Videos play from YouTube in its official player and need the internet.')}</T>
      {!list.length ? <Empty icon="videocam-off" title={t('مفيش فيديو متأكدين منه للدرس ده لسه', 'No checked video for this lesson yet')} body={t('لو عندك فيديو كويس ضيف رابطه تحت.', 'You can add a link below.')} /> : null}
      {list.map((v) => {
        const vp = snap.videos.get(keyOf(v)), at = vp && !vp.done_at && vp.seconds > 20 ? vp.seconds : v.start ?? 0;
        const fav = snap.favorites.some((f) => f.kind === 'video' && f.ref_id === v.id);
        return (
          <Card key={`${v.id}-${v.own ?? ''}`} style={{ padding: 0, overflow: 'hidden' }}>
            {play === v.id ? <Player id={v.id} start={at} onState={onPlaying} onTime={(s, d) => void act((r) => r.saveVideoTime(keyOf(v), s, d))} onEnd={() => void finish(keyOf(v), true)} onError={() => { setPlay(null); onPlaying(false); setBlocked(v.id); }} />
              : <Pressable accessibilityRole="button" accessibilityLabel={t(`شغل ${v.title}`, `Play ${v.title}`)} onPress={() => { setBlocked(null); setPlay(v.id); }} style={{ aspectRatio: 16 / 9, backgroundColor: '#0D1430', alignItems: 'center', justifyContent: 'center' }}>
                <Image source={{ uri: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` }} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" />
                <View style={{ backgroundColor: '#000000B0', borderRadius: 40, width: 62, height: 62, alignItems: 'center', justifyContent: 'center' }}><Icon n="play" size={30} color="#fff" /></View>
              </Pressable>}
            <View style={{ padding: 14, gap: 8 }}>
              <T w="b">{v.title}</T>
              {v.channel ? <T size={13} color={c.sub}>{v.channel}</T> : <T size={13} color={c.sub}>{t('رابط ضفته أنت', 'Added by you')}</T>}
              {v.about ? <T size={14} ar>{v.about}</T> : null}
              <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                {v.lang ? <Chip title={v.lang === 'ar' ? t('عربي', 'Arabic') : t('إنجليزي', 'English')} /> : null}
                {v.level ? <Chip title={[t('مبتدئ', 'Beginner'), t('متوسط', 'Intermediate'), t('متقدم', 'Advanced')][v.level - 1]} /> : null}
                {v.start ? <Chip icon="play-skip-forward" title={t(`بيبدأ من ${clock(v.start)}`, `Starts at ${clock(v.start)}`)} /> : null}
                {v.duration ? <Chip icon="time-outline" title={v.duration} /> : null}
                {vp && !vp.done_at && vp.seconds > 20 ? <Chip title={t(`وقفت عند ${duration(vp.seconds, t)}`, `Stopped at ${duration(vp.seconds, t)}`)} /> : null}
              </Row>
              {blocked === v.id ? <T size={14} color={c.warn}>{t('الفيديو ما اشتغلش جوه التطبيق. ممكن صاحبه قافل العرض بره YouTube أو النت فاصل. افتحه في YouTube.', 'This video did not play here. Open it in YouTube.')}</T> : null}
              <Row style={{ flexWrap: 'wrap' }}>
                <Btn small kind="soft" icon="logo-youtube" title={t('افتح في YouTube', 'Open in YouTube')} onPress={() => void openYt(v, at)} />
                <Btn small kind={vp?.done_at ? 'plain' : 'soft'} icon={vp?.done_at ? 'checkmark-circle' : 'ellipse-outline'} title={vp?.done_at ? t('شفته', 'Watched') : t('علّم إني شفته', 'Mark watched')} onPress={() => void finish(keyOf(v), !vp?.done_at)} />
                {v.own ? <IconBtn n="trash-outline" color={c.bad} label={t('شيل الرابط', 'Remove link')} onPress={() => void act((r) => r.deleteUserVideo(v.own!))} /> : <IconBtn n={fav ? 'star' : 'star-outline'} color={fav ? c.warn : c.sub} label={t('مفضلة', 'Favourite')} onPress={() => void act((r) => r.toggleFavorite('video', v.id, !fav))} />}
              </Row>
            </View>
          </Card>
        );
      })}
      <H icon="add-circle">{t('ضيف فيديو من عندك', 'Add your own video')}</H>
      <Card>
        <TextInput accessibilityLabel={t('رابط YouTube', 'YouTube link')} value={link} onChangeText={setLink} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://youtu.be/..." placeholderTextColor={c.sub} style={[st, { textAlign: 'left' }]} />
        <TextInput accessibilityLabel={t('اسم الفيديو', 'Video name')} value={title} onChangeText={setTitle} placeholder={t('اسم الفيديو', 'Video name')} placeholderTextColor={c.sub} style={st} />
        <Btn small title={t('ضيف', 'Add')} disabled={!link.trim() || !title.trim()} onPress={async () => {
          const id = youtubeId(link);
          if (!id) return say(t('الرابط ده مش رابط فيديو YouTube', 'That is not a YouTube video link'));
          if (list.some((v) => v.id === id)) return say(t('الفيديو ده موجود فعلًا', 'This video is already here'));
          if (await act((r) => r.addUserVideo(l.id, id, title.trim()))) { setLink(''); setTitle(''); }
        }} />
      </Card>
      <Btn title={done ? t('كمل', 'Continue') : t('كمل من غير فيديو', 'Continue without the video')} kind={done ? 'main' : 'soft'} onPress={next} />
    </>
  );
}
