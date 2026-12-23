import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { interview } from '../../content';
import type { InterviewQ } from '../../content/types';
import { marks } from '../../domain/interview';
import { useStudyTimer } from '../../state/study';
import { useStore } from '../../state/store';
import { ModelAnswer } from '../../ui/interview';
import { Btn, Card, Chip, Empty, Icon, Rich, Row, Screen, T } from '../../ui/kit';

export default function Area() {
  const { area: id, level, q: first } = useLocalSearchParams<{ area: string; level?: string; q?: string }>();
  const { t, snap, act, theme: { c } } = useStore();
  useStudyTimer();
  const area = interview.find((a) => a.id === id);
  const [shown, setShown] = useState<string[]>(first ? [first] : []);
  const [todo, setTodo] = useState(false);
  const m = useMemo(() => marks(snap.attempts), [snap.attempts]);
  if (!area) return <Screen title={t('أسئلة المقابلات', 'Interview questions')}><Empty icon="help-circle" title={t('المجال ده مش موجود', 'No such area')} body={t('ارجع لصفحة المقابلات واختار مجال.', 'Go back and choose an area.')} /></Screen>;
  const top = Number(level) || 3, pool = area.items.filter((q) => q.l <= top || q.id === first), list = [...pool].sort((a, b) => Number(b.id === first) - Number(a.id === first)).filter((q) => !todo || !m.get(q.id)?.ok || shown.includes(q.id));
  const save = (q: InterviewQ, ok: boolean) => act((r) => r.saveAttempt({ kind: 'interview', ref: 'study', passMark: 60, results: [{ id: q.id, ok }] }));
  return (
    <Screen title={t(area.ar, area.en)}>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}><Chip title={t(`الكل (${pool.length})`, `All (${pool.length})`)} on={!todo} onPress={() => setTodo(false)} /><Chip title={t(`محتاجين شغل (${pool.filter((q) => !m.get(q.id)?.ok).length})`, `To work on (${pool.filter((q) => !m.get(q.id)?.ok).length})`)} on={todo} onPress={() => { setShown([]); setTodo(true); }} /></Row>
      <T size={13} color={c.sub}>{t('جاوب بصوت عالي الأول، وبعدها افتح الإجابة.', 'Answer aloud first, then open the answer.')}</T>
      {!list.length ? <Empty icon="checkmark-circle" title={t('جاوبت على كله كويس', 'All answered well')} body={t('ارجع لهم قبل المقابلة بيوم.', 'Come back the day before the interview.')} /> : null}
      {list.map((q) => { const k = m.get(q.id), open = shown.includes(q.id); return (
        <Card key={q.id} style={{ gap: 10 }}>
          <Row style={{ alignItems: 'flex-start' }}><Icon n={k ? (k.ok ? 'checkmark-circle' : 'refresh-circle') : 'help-circle-outline'} color={k ? (k.ok ? c.ok : c.warn) : c.sub} /><Rich md={`**${q.q}**`} /></Row>
          <Row><Chip title={['Junior', 'Mid-Level', 'Senior'][q.l - 1]} /></Row>
          {open ? <><ModelAnswer q={q} /><Row style={{ flexWrap: 'wrap' }}><Btn small kind="soft" icon="checkmark" title={t('قلتها كويس', 'I had it')} onPress={() => void save(q, true).then((ok) => ok && setShown((x) => x.filter((y) => y !== q.id)))} /><Btn small kind="plain" icon="refresh" title={t('محتاج أراجعه', 'I need to review')} onPress={() => void save(q, false).then((ok) => ok && setShown((x) => x.filter((y) => y !== q.id)))} /></Row></>
            : <Btn small kind="soft" title={t('اعرض الإجابة', 'Show the answer')} onPress={() => setShown((x) => [...x, q.id])} />}
        </Card>); })}
    </Screen>);
}
