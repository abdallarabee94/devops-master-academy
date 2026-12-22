/** PDF comes from Android's print screen, which only the APK can open. In Expo Go notes go out as text. */
export const canPrint = false;
export async function printHtml(_title: string, _html: string): Promise<void> { throw new Error('not available'); }
