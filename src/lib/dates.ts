// Dates are stored as local `YYYY-MM-DD` keys.

export const key = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const parse = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (k: string, n: number) => {
  const d = parse(k);
  d.setDate(d.getDate() + n);
  return key(d);
};

export const today = () => key(new Date());

export const fmtD = (k: string) =>
  parse(k).toLocaleDateString(undefined, {month: 'short', day: 'numeric'});

export function dayLabel(k: string) {
  const t = today();
  if (k === t) return 'Today';
  if (k === addDays(t, -1)) return 'Yesterday';
  if (k === addDays(t, 1)) return 'Tomorrow';
  return parse(k).toLocaleDateString(undefined, {weekday: 'short', month: 'short', day: 'numeric'});
}

export const r0 = (n: unknown) => Math.round(+(n as number) || 0);
export const uid = () => Math.random().toString(36).slice(2, 10);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
