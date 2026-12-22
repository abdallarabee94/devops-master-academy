import { useState } from 'react';
import { shareText } from '../native/files';
import { canPrint, printHtml } from '../native/print';
import { notesHtml, notesText } from '../state/documents';
import { useStore } from '../state/store';
import { Btn, Row, Screen } from '../ui/kit';
import { NotesTab } from '../ui/lesson/NotesTab';

export default function Notes() {
  const { t, snap, repo, say } = useStore();
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } catch (e) { say(String((e as Error).message)); } setBusy(false); };
  const pdf = async () => {
    const photos = new Map<number, string[]>();
    for (const p of snap.photos) if (p.kind === 'note') { const d = await repo.photo(p.id); if (d) photos.set(+p.ref_id, [...(photos.get(+p.ref_id) ?? []), d]); }
    await printHtml('DevOps Academy notes', notesHtml(snap.notes, photos));
  };
  return (
    <Screen title={t('ملاحظاتي', 'My notes')}>
      {snap.notes.length ? <Row>
        <Btn small kind="soft" icon="document-text" title="TXT" disabled={busy} onPress={() => void run(() => shareText('devops-academy-notes.txt', 'text/plain', notesText(snap.notes)))} />
        {canPrint ? <Btn small kind="soft" icon="print" title="PDF" disabled={busy} onPress={() => void run(pdf)} /> : null}
      </Row> : null}
      <NotesTab lessonId={null} />
    </Screen>);
}
