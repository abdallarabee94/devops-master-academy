export { openDb } from './open-expo';
/** Only a browser can have the app open twice. */
export const onLostTab = (_fn: () => void) => undefined;
