import { pickText, saveText, shareText } from '../native/files';
import { dayKey, type Repo } from '../db/repo';

const name = () => `devops-academy-backup-${dayKey(new Date())}.json`;
/** Through the share sheet, so it can go to Drive or WhatsApp. */
export const shareBackup = async (repo: Repo) => shareText(name(), 'application/json', JSON.stringify(await repo.exportAll()));
/** To a folder the person picks. */
export const saveBackup = async (repo: Repo) => saveText(name(), 'application/json', JSON.stringify(await repo.exportAll()));
export async function pickBackup(): Promise<unknown | null> {
  const text = await pickText();
  if (text === null) return null;
  try { return JSON.parse(text); } catch { throw new Error('not-a-backup'); }
}
