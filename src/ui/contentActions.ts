import { lessons, rowId } from '../content';
import { check, type Kind } from '../state/content';
import type { useStore } from '../state/store';
import { confirm } from './confirm';

/** Makes a draft live, and drops the draft. */
export const publish = async (act: ReturnType<typeof useStore>['act'], kind: Kind, id: string, data: unknown) => {
  const { own: _o, edited: _e, n: _n, ...item } = check(kind, id, data).item as unknown as Record<string, unknown>;
  return act(async (r) => { await r.saveContent(rowId(kind, id), kind, JSON.stringify(item)); await r.deleteContent(rowId(kind, id, true)); });
};
/** Deletes the learner's own piece, or puts back what came with the app. */
export async function remove({ kind, id, built, hidden, act, t }: { kind: Kind; id: string; built: boolean; hidden?: boolean; act: ReturnType<typeof useStore>['act']; t: (a: string, e: string) => string }): Promise<boolean> {
  const inside = kind === 'stage' && !built ? lessons.filter((l) => l.stage === id && l.own) : [];
  if (!hidden && !(await confirm(built ? t('ترجع الأصل؟', 'Restore the original?') : t('تمسح ده؟', 'Delete this?'),
    built ? t('تعديلاتك عليه هتتشال، وهيرجع زي ما جه مع التطبيق.', 'Your changes to it are removed.') : inside.length ? t(`هيتمسح ومعاه ${inside.length} من دروسك اللي جواه، ومش هيرجعوا.`, `It is deleted with ${inside.length} of your lessons inside it.`) : t('مش هيرجع تاني.', 'This can not be undone.'),
    built ? t('رجّع الأصل', 'Restore') : t('امسح', 'Delete'), t('لا', 'No')))) return false;
  return act(async (r) => { for (const l of inside) { await r.deleteContent(rowId('lesson', l.id)); await r.deleteContent(rowId('lesson', l.id, true)); } await r.deleteContent(rowId(kind, id)); await r.deleteContent(rowId(kind, id, true)); });
}
