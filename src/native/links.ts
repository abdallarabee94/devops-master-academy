import * as Linking from 'expo-linking';
/** Opens a page outside the app. Throws when nothing on the phone can open it. */
export const openLink = (url: string): Promise<unknown> => Linking.openURL(url);
