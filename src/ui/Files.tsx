import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { PhotoRef } from '../db/repo';
import { body, head, sizeText, wrap } from '../domain/attach';
import { openFile, pickFile } from '../native/files';
import { useStore } from '../state/store';
import { confirm } from './confirm';
import { Btn, Icon, IconBtn, Row, T } from './kit';

/** Files kept with a note or a project, in the app's own database, so backups carry them. */
export function Files({ kind, refId }: { kind: Extract<PhotoRef['kind'], `file:${string}`>; refId: string }) {
  const { t, snap, repo, act, say, theme: { c } } = useStore();
  const [busy, setBusy] = useState(false);
  const list = snap.photos.filter((p) => p.kind === kind && p.ref_id === refId).flatMap((p) => { const f = head(p.head); return f ? [{ id: p.id, ...f }] : []; });
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); try { await fn(); } catch (e) { say(String((e as Error).message)); } setBusy(false); };
  const add = () => run(async () => { const f = await pickFile(); if (f) await act((r) => r.addPhoto(kind, refId, wrap(f.name, f.data))); });
  const open = (id: number, name: string, mime: string) => run(async () => { const d = await repo.photo(id); if (d) await openFile(name, mime, body(d)); });
  const drop = async (id: number, name: string) => { if (await confirm(t('تمسح الملف؟', 'Delete the file?'), name, t('امسح', 'Delete'), t('لا', 'No'))) void act((r) => r.deletePhoto(id)); };
  return (
    <View style={{ gap: 6 }}>
      {list.map((f) => <Row key={f.id}>
        <Pressable accessibilityRole="button" accessibilityLabel={t(`افتح ${f.name}`, `Open ${f.name}`)} disabled={busy} onPress={() => void open(f.id, f.name, f.mime)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}>
          <Icon n="document-attach" size={20} color={c.accent} /><T size={14} style={{ flex: 1 }} numberOfLines={1}>{f.name}</T><T size={12} color={c.sub}>{sizeText(f.size)}</T>
        </Pressable>
        <IconBtn size={20} n="trash-outline" color={c.bad} label={t(`امسح ${f.name}`, `Delete ${f.name}`)} onPress={() => void drop(f.id, f.name)} />
      </Row>)}
      <Row><Btn small kind="soft" icon="attach" title={t('ضيف ملف', 'Add a file')} disabled={busy} onPress={() => void add()} /></Row>
    </View>);
}
