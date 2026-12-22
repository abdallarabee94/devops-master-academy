type Names = readonly [one: string, two: string, few: string, many: string];
export const words = {
  card: ['بطاقة', 'بطاقتين', 'بطاقات', 'بطاقة'], minute: ['دقيقة', 'دقيقتين', 'دقايق', 'دقيقة'], day: ['يوم', 'يومين', 'أيام', 'يوم'],
  hour: ['ساعة', 'ساعتين', 'ساعات', 'ساعة'], month: ['شهر', 'شهرين', 'شهور', 'شهر'], point: ['نقطة', 'نقطتين', 'نقط', 'نقطة'],
  badge: ['شارة', 'شارتين', 'شارات', 'شارة'], cert: ['شهادة', 'شهادتين', 'شهادات', 'شهادة'],
} as const satisfies Record<string, Names>;
/** Counting in Arabic: بطاقة، بطاقتين، 3 بطاقات، 11 بطاقة. */
export function count(n: number, w: keyof typeof words): string {
  const x = words[w];
  if (n === 1) return `${x[0]} ${['دقيقة', 'بطاقة', 'ساعة', 'نقطة', 'شارة', 'شهادة'].includes(x[0]) ? 'واحدة' : 'واحد'}`;
  if (n === 2) return x[1];
  const r = n % 100;
  return `${n} ${r >= 3 && r <= 10 ? x[2] : x[3]}`;
}
