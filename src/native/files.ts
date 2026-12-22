import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** Only the APK can ask where to save; in Expo Go the share sheet offers Files and Drive. */
export const canSave = false, canShare = true;
/** Where the learner's data is, in words. */
export const here = { ar: 'الموبايل', en: 'phone' };
export async function saveText(_name: string, _mime: string, _text: string): Promise<boolean> { throw new Error('not available'); }
/** Opens the phone's share sheet with a file. */
export async function shareText(name: string, mime: string, text: string) {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(text);
  if (!(await Sharing.isAvailableAsync())) throw new Error('المشاركة مش متاحة على الجهاز ده');
  await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: name });
}
/** The text of a file the person picks, or null if they changed their mind. */
export async function pickText(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/*', 'application/octet-stream'], copyToCacheDirectory: true });
  return r.canceled ? null : new File(r.assets[0].uri).text();
}
/** A picture as a data address, or null. Expo Go keeps it as it is, so very large ones are refused. */
export async function pickImage(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true });
  if (r.canceled) return null;
  const a = r.assets[0];
  if ((a.size ?? 0) > 3_000_000) throw new Error('الصورة أكبر من 3 ميجا. صغرها أو خد Screenshot أصغر');
  return `data:${a.mimeType ?? 'image/jpeg'};base64,${await new File(a.uri).base64()}`;
}
