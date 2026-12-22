import type { TextStyle } from 'react-native';
export const accents = {
  teal: { light: '#0B7A75', dark: '#3FD0C4', soft: '#DDF3F0', softDark: '#12393B' },
  blue: { light: '#2457D6', dark: '#8AB0FF', soft: '#E3EBFF', softDark: '#1B2C5C' },
  violet: { light: '#6B3FD4', dark: '#BBA2FF', soft: '#EEE7FF', softDark: '#33265F' },
  orange: { light: '#B4500B', dark: '#FFB072', soft: '#FFECDD', softDark: '#4A2A14' },
} as const;
export type AccentId = keyof typeof accents;

export function makeTheme(dark: boolean, accent: AccentId, scale: number) {
  const a = accents[accent];
  const c = dark
    ? { bg: '#0B1226', card: '#141D38', raised: '#1B2647', line: '#2A3760', text: '#EEF2FF', sub: '#A9B5D6', accent: a.dark, onAccent: '#08111F', soft: a.softDark, ok: '#5CD69B', okSoft: '#12372B', bad: '#FF9C95', badSoft: '#43201F', warn: '#FFCE73', warnSoft: '#40310F', hero: '#17244A', heroText: '#FFFFFF', heroSub: '#B9C6EA' }
    : { bg: '#F4F6FB', card: '#FFFFFF', raised: '#EDF1F9', line: '#DCE2EF', text: '#131B33', sub: '#55607E', accent: a.light, onAccent: '#FFFFFF', soft: a.soft, ok: '#0F7A4B', okSoft: '#DDF4E8', bad: '#B3261E', badSoft: '#FCE6E4', warn: '#8A5A00', warnSoft: '#FFF1D2', hero: '#0F1B3D', heroText: '#FFFFFF', heroSub: '#B9C6EA' };
  return { dark, c, f: (n: number) => Math.round(n * scale), code: { bg: '#0D1430', text: '#E6ECFF', sub: '#93A3D1', line: '#26325C' } };
}
export type Theme = ReturnType<typeof makeTheme>;
/** Commands show each character as typed: without this `~>` and `=>` are drawn as arrows in a browser. */
export const plain = { fontVariantLigatures: 'none' } as TextStyle;
export const font = { r: 'Cairo_400Regular', m: 'Cairo_600SemiBold', b: 'Cairo_700Bold', mono: 'JetBrainsMono_400Regular' };
