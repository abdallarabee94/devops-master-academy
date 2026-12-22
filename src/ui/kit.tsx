import Ionicons from '@expo/vector-icons/Ionicons';
import { dirAttr, dirStyle } from './dir';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { useStore } from '../state/store';
import { copy } from '../native/clipboard';
import { asLtr, asRtl, blocks, isolate, type Inline } from './text';
import { font, plain } from './theme';
import { useWide } from './wide';

export type IconName = keyof typeof Ionicons.glyphMap;
export const Icon = ({ n, size = 22, color }: { n: IconName; size?: number; color: string }) => <Ionicons name={n} size={size} color={color} />;
const flat = (x: ReactNode): ReactNode => (Array.isArray(x) && x.every((y) => ['string', 'number'].includes(typeof y)) ? x.join('') : x);

type TP = TextProps & { size?: number; w?: 'r' | 'm' | 'b'; color?: string; center?: boolean; ar?: boolean; style?: StyleProp<TextStyle>; children?: ReactNode };
/** All app text. `ar` marks lesson text, which stays right to left in the English interface too. */
export function T({ size = 15, w = 'r', color, center, ar, style, children, ...rest }: TP) {
  const { theme, rtl } = useStore();
  const r = rtl || ar;
  const kids = flat(children);
  const fs = theme.f(size);
  return (
    <Text {...rest} style={[{ fontFamily: font[w], fontSize: fs, lineHeight: Math.round(fs * 1.7), color: color ?? theme.c.text, textAlign: center ? 'center' : 'start', includeFontPadding: false }, style]}>
      {typeof kids === 'string' ? (r ? asRtl(kids) : asLtr(kids)) : kids}
    </Text>
  );
}

export function Card({ children, style, onPress, label }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string }) {
  const { theme: { c } } = useStore();
  const base: ViewStyle = { backgroundColor: c.card, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: c.line, gap: 8 };
  return onPress
    ? <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [base, style, pressed && { opacity: 0.75 }]}>{children}</Pressable>
    : <View style={[base, style]}>{children}</View>;
}
export const Row = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>{children}</View>;

export function Btn({ title, onPress, kind = 'main', icon, disabled, small }: { title: string; onPress: () => void; kind?: 'main' | 'soft' | 'plain' | 'bad'; icon?: IconName; disabled?: boolean; small?: boolean }) {
  const { theme: { c } } = useStore();
  const bg = { main: c.accent, soft: c.soft, plain: 'transparent', bad: c.badSoft }[kind];
  const fg = { main: c.onAccent, soft: c.accent, plain: c.accent, bad: c.bad }[kind];
  return (
    <Pressable accessibilityRole="button" aria-disabled={!!disabled} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ backgroundColor: bg, borderRadius: 14, minHeight: small ? 40 : 50, paddingHorizontal: small ? 14 : 18, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 })}>
      {icon ? <Icon n={icon} size={small ? 18 : 20} color={fg} /> : null}
      <T w="b" size={small ? 14 : 16} color={fg} style={{ flexShrink: 1 }} center>{title}</T>
    </Pressable>
  );
}
export function IconBtn({ n, onPress, label, color, size = 24 }: { n: IconName; onPress: () => void; label: string; color?: string; size?: number }) {
  const { theme: { c } } = useStore();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress} style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Icon n={n} size={size} color={color ?? c.text} /></Pressable>;
}
export function Chip({ title, on, onPress, icon }: { title: string; on?: boolean; onPress?: () => void; icon?: IconName }) {
  const { theme: { c } } = useStore();
  const body = <>{icon ? <Icon n={icon} size={15} color={on ? c.onAccent : c.sub} /> : null}<T size={13} w="m" color={on ? c.onAccent : c.sub}>{title}</T></>;
  const st: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: on ? c.accent : c.raised, borderRadius: 99, paddingHorizontal: 13, paddingVertical: onPress ? 7 : 3 };
  return onPress ? <Pressable accessibilityRole="button" aria-selected={!!on} onPress={onPress} style={st}>{body}</Pressable> : <View style={st}>{body}</View>;
}

export function Bar({ value, color, h = 8, track }: { value: number; color?: string; h?: number; track?: string }) {
  const { theme: { c } } = useStore();
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }} style={{ height: h, borderRadius: h, backgroundColor: track ?? c.raised, overflow: 'hidden', flexDirection: 'row' }}>
      <View style={{ width: `${pct}%`, backgroundColor: color ?? c.accent, borderRadius: h }} />
    </View>
  );
}
export function Ring({ value, size = 96, stroke = 10, color, track, children }: { value: number; size?: number; stroke?: number; color: string; track: string; children?: ReactNode }) {
  const r = (size - stroke) / 2, len = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        {value > 0 ? <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${len * Math.min(1, value)} ${len}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} /> : null}
      </Svg>
      {children}
    </View>
  );
}

export function Header({ title, right, back = true }: { title: string; right?: ReactNode; back?: boolean }) {
  const { theme: { c }, rtl, t } = useStore();
  const top = useSafeAreaInsets().top;
  return (
    <View style={{ paddingTop: top + 6, paddingBottom: 6, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: c.bg }}>
      {back ? <IconBtn n={rtl ? 'arrow-forward' : 'arrow-back'} label={t('رجوع', 'Back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /> : <View style={{ width: 12 }} />}
      <T w="b" size={19} style={{ flex: 1 }} numberOfLines={2} accessibilityRole="header">{title}</T>
      {right}
    </View>
  );
}
export function Screen({ title, right, back, children, header, grid }: { grid?: boolean; title?: string; right?: ReactNode; back?: boolean; children: ReactNode; header?: ReactNode }) {
  const { theme: { c } } = useStore();
  const bottom = useSafeAreaInsets().bottom, wide = useWide();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {header ?? (title ? <Header title={title} right={right} back={back} /> : null)}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 6, paddingBottom: bottom + 28, gap: 12, maxWidth: !wide ? 760 : grid ? 1160 : 860, width: '100%', alignSelf: 'center' }}>{children}</ScrollView>
    </View>
  );
}
export function Empty({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  const { theme: { c } } = useStore();
  return <Card style={{ alignItems: 'center', paddingVertical: 28 }}><Icon n={icon} size={38} color={c.sub} /><T w="b" size={17} center>{title}</T><T color={c.sub} center>{body}</T></Card>;
}
export const H = ({ children, icon }: { children: string; icon?: IconName }) => {
  const { theme: { c } } = useStore();
  return <Row style={{ marginTop: 6, gap: 8 }}>{icon ? <Icon n={icon} size={20} color={c.accent} /> : null}<T w="b" size={18} style={{ flex: 1 }} accessibilityRole="header">{children}</T></Row>;
};

export function useCopy() {
  const { say, t } = useStore();
  return async (s: string) => {
    try { await copy(s); say(t('اتنسخ', 'Copied')); } catch { say(t('النسخ ما اشتغلش', 'Copy failed')); }
  };
}
/** Commands and code: always left to right, wraps instead of hiding the end of a line. */
export function CodeBlock({ code, where }: { code: string; where?: string }) {
  const { theme, t } = useStore();
  const copy = useCopy();
  const [done, setDone] = useState(false);
  return (
    <View {...dirAttr('ltr')} style={{ backgroundColor: theme.code.bg, borderRadius: 14, borderWidth: 1, borderColor: theme.code.line, ...dirStyle('ltr') }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingStart: 14 }}>
        <T size={12} w="m" color={theme.code.sub}>{where ?? 'Terminal'}</T>
        <Pressable accessibilityRole="button" accessibilityLabel={t('انسخ الأمر', 'Copy command')} hitSlop={8} style={{ flexDirection: 'row', gap: 5, alignItems: 'center', paddingHorizontal: 14, minHeight: 40 }}
          onPress={() => { void copy(code.trim()); setDone(true); setTimeout(() => setDone(false), 1500); }}>
          <Icon n={done ? 'checkmark' : 'copy-outline'} size={16} color={theme.code.text} /><T size={12} w="m" color={theme.code.text}>Copy</T>
        </Pressable>
      </View>
      <Text selectable style={{ ...plain, fontFamily: font.mono, fontSize: theme.f(13), lineHeight: theme.f(22), color: theme.code.text, paddingHorizontal: 14, paddingBottom: 14, textAlign: 'left' }}>{asLtr(code.trimEnd())}</Text>
    </View>
  );
}

function Parts({ parts, prefix }: { parts: Inline[]; prefix: string }) {
  const { theme } = useStore();
  return <>{prefix}{parts.map((x, i) => x.k === 'code'
    ? <Text key={i} style={{ ...plain, fontFamily: font.mono, fontSize: theme.f(14), color: theme.c.accent, backgroundColor: theme.c.raised }}>{isolate(x.s)}</Text>
    : x.k === 'bold' ? <Text key={i} style={{ fontFamily: font.b }}>{x.s}</Text> : x.s)}</>;
}
/** Lesson text. The lessons are written in Arabic, so this is right to left whatever the interface language is. */
export function Rich({ md, size = 16, color, lines }: { md: string; size?: number; color?: string; lines?: boolean }) {
  const { theme: { c } } = useStore();
  return (
    <View {...dirAttr('rtl')} style={{ gap: 10, ...dirStyle('rtl') }}>
      {blocks(md, lines).map((b, i) => {
        if (b.k === 'code') return <CodeBlock key={i} code={b.s} where={b.lang || undefined} />;
        const body = <Parts parts={b.parts} prefix={'\u200F'} />;
        if (b.k === 'li') return <View key={i} style={{ flexDirection: 'row', gap: 8 }}><T size={size} w="b" color={c.accent} ar>{b.n ? `${b.n}.` : '•'}</T><T size={size} color={color} style={{ flex: 1 }} ar>{body}</T></View>;
        if (b.k === 'quote') return <View key={i} style={{ backgroundColor: c.warnSoft, borderRadius: 12, padding: 12, flexDirection: 'row', gap: 8 }}><Icon n="bulb" size={19} color={c.warn} /><T size={size - 1} color={c.text} style={{ flex: 1 }} ar>{body}</T></View>;
        return <T key={i} ar size={b.k === 'h' ? size + 1 : size} w={b.k === 'h' ? 'b' : 'r'} color={color}>{body}</T>;
      })}
    </View>
  );
}
export function Toast() {
  const { message, theme: { c } } = useStore();
  const bottom = useSafeAreaInsets().bottom;
  if (!message) return null;
  return <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', bottom: bottom + 84, start: 24, end: 24, alignItems: 'center' }}><View style={{ backgroundColor: c.text, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 8 }}><T color={c.bg} w="m" center>{message}</T></View></View>;
}
