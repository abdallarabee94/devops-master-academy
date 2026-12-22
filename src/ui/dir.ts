import { Platform, type ViewProps } from 'react-native';
/** Sets the reading direction of a part of the screen. Phones take it as a style, the browser as an attribute. */
export const dir = (d: 'rtl' | 'ltr'): ViewProps => (Platform.OS === 'web' ? ({ dir: d } as ViewProps) : { style: { direction: d } });
/** For a View that already has its own style. */
export const dirStyle = (d: 'rtl' | 'ltr') => (Platform.OS === 'web' ? {} : { direction: d });
export const dirAttr = (d: 'rtl' | 'ltr') => (Platform.OS === 'web' ? ({ dir: d } as object) : {});
