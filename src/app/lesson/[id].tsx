import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { lessonById, stageById } from '../../content';
import type { Lesson } from '../../content/types';
import type { Part } from '../../db/repo';
import { lessonPct, partDone, requiredParts, showPct } from '../../domain/progress';
import { nextPart, partName } from '../../state/derived';
import { useStudyTimer } from '../../state/study';
import { useStore } from '../../state/store';
import { LabTab } from '../../ui/lesson/LabTab';
import { NotesTab } from '../../ui/lesson/NotesTab';
import { QuizTab } from '../../ui/lesson/QuizTab';
import { ReadTab } from '../../ui/lesson/ReadTab';
import { VideoTab } from '../../ui/lesson/VideoTab';
import { useWide } from '../../ui/wide';
import { Bar, Empty, Header, Icon, IconBtn, Row, Screen, T } from '../../ui/kit';

type Tab = Part | 'notes';
const TABS: Tab[] = ['read', 'video', 'lab', 'quiz', 'notes'];
/** A lesson the learner wrote may have no lab or no quiz. */
const has = (l: Lesson, x: Tab) => (x === 'lab' ? l.lab.steps.length > 0 : x === 'quiz' ? l.quiz.length > 0 : true);

export default function LessonScreen() {
  const q = useLocalSearchParams<{ id: string; part?: string }>();
  const store = useStore();
  const { theme: { c }, t, snap, rules, act } = store;
  const l = lessonById.get(q.id);
  const [tab, setTab] = useState<Tab>(() => (TABS.includes(q.part as Tab) && l && has(l, q.part as Tab) ? (q.part as Tab) : l ? nextPart(l, store) : 'read'));
  const [playing, setPlaying] = useState(false);
  const bottom = useSafeAreaInsets().bottom, wide = useWide();
  useStudyTimer(playing);
  useEffect(() => { if (l && tab !== 'notes') void act((r) => r.openLesson(l.id, tab)); }, [l, tab, act]);

  if (!l) return <Screen title={t('الدرس', 'Lesson')}><Empty icon="help-circle" title={t('الدرس ده مش موجود', 'Lesson not found')} body={t('ممكن يكون اتغير في تحديث.', 'It may have changed in an update.')} /></Screen>;

  const p = snap.progress.get(l.id), pct = lessonPct(l, snap.progress, rules);
  const fav = snap.favorites.some((f) => f.kind === 'lesson' && f.ref_id === l.id);
  const st = stageById.get(l.stage)!;
  const next = () => { const n = requiredParts(l, rules).find((x) => x !== tab && !partDone(p, x)); if (n) setTab(n); };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={t(l.title, l.en)} right={<Row style={{ gap: 0 }}><IconBtn n="create-outline" color={c.sub} label={t('عدّل الدرس', 'Edit this lesson')} onPress={() => router.push({ pathname: '/content/lesson/[id]', params: { id: l.id } })} /><IconBtn n={fav ? 'star' : 'star-outline'} color={fav ? c.warn : c.sub} label={fav ? t('شيل من المفضلة', 'Remove from favourites') : t('ضيف للمفضلة', 'Add to favourites')} onPress={() => void act((r) => r.toggleFavorite('lesson', l.id, !fav))} /></Row>} />
      <View style={{ paddingHorizontal: 16, gap: 8, paddingBottom: 8, maxWidth: wide ? 900 : undefined, width: '100%', alignSelf: 'center' }}>
        <Row><T size={12} color={c.sub} style={{ flex: 1 }}>{t(st.ar, st.en)} · {t('درس', 'Lesson')} {l.n}</T><T size={12} w="b">{showPct(pct)}%</T></Row>
        <Bar value={pct} h={6} />
        <View style={{ flexDirection: 'row', backgroundColor: c.raised, borderRadius: 14, padding: 4 }}>
          {TABS.filter((x) => has(l, x)).map((x) => {
            const on = x === tab, d = x !== 'notes' && partDone(p, x);
            return <Pressable key={x} accessibilityRole="tab" aria-selected={on} onPress={() => { setPlaying(false); setTab(x); }} style={{ flex: 1, minHeight: 42, borderRadius: 11, backgroundColor: on ? c.card : 'transparent', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 3 }}>
              {d ? <Icon n="checkmark-circle" size={14} color={c.ok} /> : null}<T size={12.5} w={on ? 'b' : 'm'} color={on ? c.accent : c.sub} center numberOfLines={1}>{x === 'notes' ? t('ملاحظات', 'Notes') : partName(x, t)}</T></Pressable>;
          })}
        </View>
      </View>
      <ScrollView key={tab} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: bottom + 32, gap: 12, maxWidth: wide ? 900 : 760, width: '100%', alignSelf: 'center' }}>
        {tab === 'read' ? <ReadTab l={l} next={next} /> : tab === 'video' ? <VideoTab l={l} next={next} onPlaying={setPlaying} /> : tab === 'lab' ? <LabTab l={l} next={next} /> : tab === 'quiz' ? <QuizTab l={l} go={setTab} /> : <NotesTab lessonId={l.id} />}
      </ScrollView>
    </View>
  );
}
