import { View } from 'react-native';
import { dirAttr, dirStyle } from './dir';
import type { Diagram } from '../content/types';
import { useStore } from '../state/store';
import { CodeBlock, Icon, Rich, T } from './kit';

export function DiagramView({ d }: { d: Diagram }) {
  const { theme: { c } } = useStore();
  return (
    <View {...dirAttr('rtl')} style={{ gap: 8, ...dirStyle('rtl'), backgroundColor: c.raised, borderRadius: 16, padding: 14 }}>
      {d.title ? <T w="b" size={14} color={c.sub} ar center>{d.title}</T> : null}
      {d.type === 'tree' ? <CodeBlock code={d.text} where="شكل الشجرة" /> : null}
      {d.type === 'flow' ? d.items.map((x, i) => (
        <View key={i} style={{ alignItems: 'center', gap: 4 }}>
          {i > 0 ? <Icon n="arrow-down" size={18} color={c.accent} /> : null}
          <View style={{ backgroundColor: c.card, borderColor: c.accent, borderWidth: 1.5, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 14, width: '100%' }}>
            <T w="b" ar center>{x.t}</T>{x.s ? <T size={13} color={c.sub} ar center>{x.s}</T> : null}
          </View>
        </View>)) : null}
      {d.type === 'layers' ? <View style={{ borderRadius: 14, overflow: 'hidden', gap: 3 }}>{d.items.map((x, i) => (
        <View key={i} style={{ backgroundColor: i % 2 ? c.card : c.soft, paddingVertical: 9, paddingHorizontal: 14 }}>
          <T w="b" ar center>{x.t}</T>{x.s ? <T size={13} color={c.sub} ar center>{x.s}</T> : null}
        </View>))}</View> : null}
      {d.type === 'table' ? <View style={{ borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: c.line }}>{[d.head, ...d.rows].map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', backgroundColor: i === 0 ? c.soft : c.card, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
          {r.map((x, k) => <View key={k} style={{ flex: 1, padding: 8, borderStartWidth: k ? 1 : 0, borderColor: c.line }}>{i === 0 ? <T w="b" size={13} ar>{x}</T> : <Rich md={x || '—'} size={13} />}</View>)}
        </View>))}</View> : null}
    </View>
  );
}
