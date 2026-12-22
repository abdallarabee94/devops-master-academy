import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, View } from 'react-native';
import type { PhotoRef } from '../db/repo';
import { pickImage } from '../native/files';
import { useStore } from '../state/store';
import { confirm } from './confirm';
import { Btn, IconBtn, Row, T } from './kit';

/** Pictures kept with a note, a lab or a project. They are saved in the app's own database, so backups carry them. */
export function Photos({ kind, refId }: { kind: PhotoRef['kind']; refId: string }) {
  const { t, snap, act, say } = useStore();
  const [busy, setBusy] = useState(false);
  const list = snap.photos.filter((p) => p.kind === kind && p.ref_id === refId);
  const add = async () => {
    setBusy(true);
    try { const d = await pickImage(); if (d) await act((r) => r.addPhoto(kind, refId, d)); } catch (e) { say(String((e as Error).message)); }
    setBusy(false);
  };
  return (
    <View style={{ gap: 8 }}>
      {list.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{list.map((p) => <Thumb key={p.id} id={p.id} />)}</ScrollView> : null}
      <Row><Btn small kind="soft" icon="image" title={t('ضيف صورة', 'Add a picture')} disabled={busy} onPress={() => void add()} />{list.length ? <T size={12}>{list.length}</T> : null}</Row>
    </View>);
}
function Thumb({ id }: { id: number }) {
  const { t, repo, act, theme: { c } } = useStore();
  const [data, setData] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { let on = true; void repo.photo(id).then((d) => { if (on) setData(d); }).catch(() => undefined); return () => { on = false; }; }, [repo, id]);
  if (!data) return <View style={{ width: 92, height: 92, borderRadius: 12, backgroundColor: c.raised }} />;
  return <>
    <Pressable accessibilityRole="imagebutton" accessibilityLabel={t('افتح الصورة', 'Open the picture')} onPress={() => setOpen(true)}><Image source={{ uri: data }} style={{ width: 92, height: 92, borderRadius: 12, backgroundColor: c.raised }} /></Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={{ flex: 1, backgroundColor: '#000', paddingVertical: 36 }}>
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 8 }}><IconBtn n="close" color="#fff" label={t('اقفل', 'Close')} onPress={() => setOpen(false)} /><IconBtn n="trash" color="#FF9C95" label={t('امسح الصورة', 'Delete the picture')} onPress={async () => { if (await confirm(t('تمسح الصورة؟', 'Delete the picture?'), t('مش هترجع تاني.', 'This can not be undone.'), t('امسح', 'Delete'), t('لا', 'No'))) { setOpen(false); void act((r) => r.deletePhoto(id)); } }} /></Row>
        <Image source={{ uri: data }} resizeMode="contain" style={{ flex: 1 }} />
      </View>
    </Modal></>;
}
