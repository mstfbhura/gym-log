// App logic, ported from the original single-file FITCORE app. Every function
// takes the saved data explicitly, so it can run in render or in tests.

import {BIG, EXDB, FOC, FOODS, LIB, MUS, SPL, WD, WDN, autoSplit, type Food} from './data';
import {addDays, parse, r0, today} from './dates';
import type {AppData, Day, Plan, Profile, Session, Targets} from './types';

export const norm = (d: Partial<Day>): Day => {
  d.meals = d.meals || [];
  d.sets = d.sets || [];
  d.water = d.water || 0;
  d.chk = d.chk || {};
  d.meas = d.meas || {};
  if (d.weight === undefined) d.weight = null;
  return d as Day;
};

export const getDay = (S: AppData, k: string): Day => S.D[k] || norm({kind: 'day', date: k});

/* ---------- targets ---------- */

export function targets(P: Profile | null): Targets {
  const o = (P && P.ovr) || {};
  let t: Targets = {kcal: 2600, p: 160, c: 320, f: 75, est: true};
  if (P && P.wt && P.ht && P.age) {
    const w = +P.wt;
    const bmr = 10 * w + 6.25 * +P.ht - 5 * +P.age + (P.sex === 'f' ? -161 : 5);
    const tdee = bmr * (+(P.act ?? 0) || 1.55);
    const adj = +(P.goal ?? 0) || 0;
    let k = Math.round((tdee + adj) / 10) * 10;
    k = Math.max(k, P.sex === 'f' ? 1200 : 1500);
    const p = Math.round(w * (adj === 0 ? 1.8 : 2.0));
    const f = Math.round(w * 0.8);
    const c = Math.max(0, Math.round((k - p * 4 - f * 9) / 4));
    t = {kcal: k, p, c, f, bmr: Math.round(bmr), tdee: Math.round(tdee), est: false};
  }
  for (const x of ['kcal', 'p', 'c', 'f'] as const) if (o[x]) t[x] = +o[x]!;
  return t;
}

export const waterGoal = (P: Profile | null) =>
  P && +(P.water ?? 0) > 0 ? +P.water! : Math.max(3, Math.round((((P && +(P.wt ?? 0)) || 75) * 0.035 * 4)) / 4);

export const supps = (P: Profile | null) =>
  P && Array.isArray(P.supps) ? P.supps : ['Creatine', 'Whey isolate'];

export const totals = (d: Day) =>
  d.meals.reduce(
    (a, m) => ({k: a.k + (+m.k || 0), p: a.p + (+m.p || 0), c: a.c + (+m.c || 0), f: a.f + (+m.f || 0)}),
    {k: 0, p: 0, c: 0, f: 0},
  );

/* ---------- plan ---------- */

export const getPlan = (P: Profile | null): Plan | null =>
  P && P.plan && P.plan.wd && P.plan.wd.length ? P.plan : null;

export const isMain = (n: string): 0 | 1 => (EXDB[n] ? EXDB[n][2] : 0);

/** The session planned for a day: null with no plan, 'rest', or a session. */
export function sessionFor(P: Profile | null, k: string): Session | 'rest' | null {
  const pl = getPlan(P);
  if (!pl) return null;
  const ord = WD.filter(d => pl.wd.includes(d));
  const i = ord.indexOf(parse(k).getDay());
  if (i < 0) return 'rest';
  if (pl.split === 'Custom') {
    const c = (pl.custom || []).filter(x => x.ex && x.ex.length);
    if (!c.length) return null;
    const s = c[i % c.length];
    return {n: s.n, ex: s.ex.map(e => [e, isMain(e)])};
  }
  const names = SPL[pl.split] && SPL[pl.split].length ? SPL[pl.split] : SPL[autoSplit(ord.length)];
  const n = names[i % names.length];
  return {n, ex: LIB[n]};
}

export function target(P: Profile | null, name: string, main: 0 | 1 | boolean) {
  const f = FOC[(getPlan(P) || ({} as Plan)).focus] || FOC.muscle;
  const [s, lo, hi] = main ? f[1] : f[2];
  return {s, lo, hi, l: name === 'Plank' ? `${s} × 30–60 s` : `${s} × ${lo}–${hi}`};
}

export const sessionSets = (P: Profile | null, ses: Session) =>
  ses.ex.reduce((a, [n, m]) => a + target(P, n, m).s, 0);

export const sessionDone = (P: Profile | null, ses: Session, d: Day) =>
  ses.ex.reduce((a, [n, m]) => a + Math.min(target(P, n, m).s, d.sets.filter(x => x.ex === n).length), 0);

export function musLabel(ex: [string, unknown][]) {
  const m: string[] = [];
  for (const [e] of ex) for (const x of (EXDB[e] || [[]])[0]) if (!m.includes(x)) m.push(x);
  return m
    .slice(0, 3)
    .map(s => s.charAt(0).toUpperCase() + s.slice(1))
    .join(' · ');
}

/** The most recent day before `before` with sets of this exercise. */
export function history(S: AppData, ex: string, before: string) {
  for (const k of Object.keys(S.D)
    .filter(k => k < before)
    .sort()
    .reverse()) {
    const s = S.D[k].sets.filter(x => x.ex.toLowerCase() === ex.toLowerCase());
    if (s.length) return {k, s};
  }
  return null;
}

export type Suggestion = string | {w: number; r: number; txt: string};

/** Progressive overload: what to lift next time. */
export function suggestion(S: AppData, ex: string, main: 0 | 1 | boolean, cur: string): Suggestion {
  const h = history(S, ex, cur);
  const t = target(S.P, ex, main);
  if (ex === 'Plank') return h ? 'Add 10 s to each hold' : 'Hold 30 s, build to 60 s';
  if (!h) return `First time: pick a weight you could lift ${t.hi + 2} times, do ${t.hi}`;
  const w = Math.max(...h.s.map(x => x.w));
  const top = h.s.filter(x => x.w === w);
  const minR = Math.min(...top.map(x => x.r));
  const maxR = Math.max(...top.map(x => x.r));
  const lower = EXDB[ex] && EXDB[ex][0].some(m => ['quads', 'glutes', 'hamstrings', 'lower back'].includes(m));
  const inc = main ? (lower ? 5 : 2.5) : w >= 20 ? 2 : 1;
  if (minR >= t.hi)
    return {
      w: +(w + inc).toFixed(1),
      r: t.lo,
      txt: `Go up: ${+(w + inc).toFixed(1)} kg × ${t.lo}–${t.hi} (you hit ${t.hi}+ on every set)`,
    };
  if (maxR >= t.lo)
    return {w, r: Math.min(t.hi, maxR + 1), txt: `Same ${w} kg, beat last time: aim for ${Math.min(t.hi, maxR + 1)} reps`};
  const nw = Math.max(0, Math.round((w * 0.95) / 2.5) * 2.5);
  return {w: nw, r: t.lo, txt: `Drop to ${nw} kg and own ${t.lo}–${t.hi} clean reps`};
}

export const sugText = (s: Suggestion) => (typeof s === 'string' ? s : s.txt);

/** Estimated one-rep max (Epley). */
export const e1 = (w: number, r: number) => (r === 1 ? w : w * (1 + r / 30));

export function isPR(S: AppData, ex: string, w: number, r: number, id: string) {
  let best = 0;
  let n = 0;
  for (const k in S.D)
    for (const s of S.D[k].sets)
      if (s.ex === ex && s.id !== id) {
        n++;
        best = Math.max(best, e1(s.w, s.r));
      }
  return n > 0 && e1(w, r) > best;
}

/* ---------- muscles ---------- */

export type MuscleState = 'Fresh' | 'Ready' | 'Recovering' | 'Fatigued';
export type MuscleStat = {vol: number; last: number; lastK: string | null; rec: number | null; state: MuscleState};

export function muscleStats(S: AppData): Record<string, MuscleStat> {
  const now = Date.now();
  const t = today();
  const st: Record<string, MuscleStat> = {};
  MUS.forEach(m => (st[m] = {vol: 0, last: 0, lastK: null, rec: null, state: 'Fresh'}));
  for (const k of Object.keys(S.D)) {
    const age = (parse(t).getTime() - parse(k).getTime()) / 864e5;
    if (age < 0) continue;
    for (const s of S.D[k].sets) {
      const e = EXDB[s.ex];
      if (!e) continue;
      const add = (m: string, v: number) => {
        if (!st[m]) return;
        if (age < 7) st[m].vol += v;
        const at = s.at || parse(k).getTime() + 18 * 36e5;
        if (at > st[m].last) {
          st[m].last = at;
          st[m].lastK = k;
        }
      };
      e[0].forEach(m => add(m, 1));
      e[1].forEach(m => add(m, 0.5));
    }
  }
  for (const m of MUS) {
    const s = st[m];
    const rec = (BIG.includes(m) ? 72 : 48) * 36e5;
    s.rec = s.last ? Math.max(0, Math.min(100, Math.round(((now - s.last) / rec) * 100))) : null;
    s.state = s.rec == null || now - s.last > 14 * 864e5 ? 'Fresh' : s.rec < 50 ? 'Fatigued' : s.rec < 90 ? 'Recovering' : 'Ready';
  }
  return st;
}

/* ---------- score, streak, XP, badges ---------- */

export function workoutDone(S: AppData, k: string) {
  const d = getDay(S, k);
  const s = sessionFor(S.P, k);
  if (d.chk.workout) return true;
  if (s && s !== 'rest') return d.sets.length >= sessionSets(S.P, s) * 0.75;
  return d.sets.length > 0;
}

export function score(S: AppData, k: string) {
  const d = getDay(S, k);
  const t = targets(S.P);
  const s = totals(d);
  const ses = sessionFor(S.P, k);
  const sp = supps(S.P);
  const parts: [string, number][] = [];
  parts.push(['Protein', 25 * Math.min(1, s.p / t.p)]);
  const dev = Math.abs(s.k - t.kcal) / t.kcal;
  parts.push(['Calories', s.k ? 20 * Math.max(0, 1 - Math.max(0, dev - 0.05) / 0.25) : 0]);
  parts.push(['Training', ses === 'rest' ? 25 : workoutDone(S, k) ? 25 : Math.min(20, d.sets.length * 2)]);
  parts.push(['Water', 15 * Math.min(1, (d.water * 0.25) / waterGoal(S.P))]);
  parts.push(['Supplements', sp.length ? (15 * sp.filter(x => d.chk[x]).length) / sp.length : 15]);
  return {total: r0(parts.reduce((a, p) => a + p[1], 0)), parts};
}

export function streak(S: AppData) {
  const ks = Object.keys(S.D)
    .filter(k => S.D[k].meals.length || S.D[k].sets.length)
    .sort();
  if (!ks.length) return 0;
  const first = ks[0];
  const t = today();
  let n = 0;
  const done = (k: string) => {
    const s = sessionFor(S.P, k);
    const d = getDay(S, k);
    if (s === 'rest') return true;
    if (s) return workoutDone(S, k);
    return d.sets.length > 0 || d.meals.length > 0;
  };
  if (done(t)) n++;
  for (let k = addDays(t, -1); k >= first; k = addDays(k, -1)) {
    if (!done(k)) break;
    n++;
    if (n > 3650) break;
  }
  return n;
}

export const lvlOf = (xp: number) => {
  let n = 1;
  while (50 * n * (n + 1) <= xp) n++;
  return n;
};
export const lvlStart = (n: number) => 50 * (n - 1) * n;
const TITLES: [number, string][] = [
  [30, 'Legend'],
  [22, 'Beast'],
  [15, 'Titan'],
  [10, 'Steel'],
  [6, 'Iron'],
  [3, 'Grinder'],
  [1, 'Rookie'],
];
export const levelTitle = (n: number) => TITLES.find(([l]) => n >= l)![1];

export type Stats = {
  xp: number;
  txp: number;
  sets: number;
  vol: number;
  maxw: number;
  prs: number;
  pdays: number;
  wdays: number;
  streak: number;
};

export function stats(S: AppData): Stats {
  const t = targets(S.P);
  const best: Record<string, number> = {};
  const td = today();
  const wg = waterGoal(S.P);
  const sp = supps(S.P);
  let xp = 0,
    txp = 0,
    sets = 0,
    vol = 0,
    maxw = 0,
    prs = 0,
    pdays = 0,
    wdays = 0;
  for (const k of Object.keys(S.D).sort()) {
    const d = S.D[k];
    let x = 0;
    for (const s of d.sets.slice().sort((a, b) => (a.at || 0) - (b.at || 0))) {
      const e = e1(s.w, s.r);
      if (best[s.ex] != null && e > best[s.ex]) {
        prs++;
        x += 25;
      }
      best[s.ex] = Math.max(best[s.ex] || 0, e);
      sets++;
      vol += s.w * s.r;
      maxw = Math.max(maxw, s.w);
      x += 10;
    }
    x += Math.min(8, d.meals.length) * 5 + Math.min(16, d.water) * 2 + sp.filter(q => d.chk[q]).length * 10;
    if (d.meals.length && totals(d).p >= t.p) {
      x += 30;
      pdays++;
    }
    if (d.water * 0.25 >= wg) {
      wdays++;
      x += 20;
    }
    if (d.sets.length && workoutDone(S, k)) x += 50;
    xp += x;
    if (k === td) txp = x;
  }
  xp += S.PH.length * 20 + S.CO.filter(c => c.r === 'u').length * 5;
  return {xp, txp, sets, vol, maxw, prs, pdays, wdays, streak: streak(S)};
}

export type Badge = {id: string; name: string; desc: string; test: (s: Stats, S: AppData) => boolean; icon: string};

export const BADGES: Badge[] = [
  {id: 'first', name: 'First rep', desc: 'Log your first set', test: s => s.sets >= 1, icon: 'dumb'},
  {id: 'plan', name: 'Planner', desc: 'Set a weekly plan', test: (_, S) => !!getPlan(S.P), icon: 'cal'},
  {id: 's7', name: 'Week warrior', desc: '7-day streak', test: s => s.streak >= 7, icon: 'flame'},
  {id: 's30', name: 'Iron month', desc: '30-day streak', test: s => s.streak >= 30, icon: 'flame'},
  {id: 'c100', name: 'Century', desc: '100 sets logged', test: s => s.sets >= 100, icon: 'bolt'},
  {id: 'c500', name: 'Volume king', desc: '500 sets logged', test: s => s.sets >= 500, icon: 'crown'},
  {id: 'ton', name: 'Ten tonnes', desc: '10,000 kg lifted in total', test: s => s.vol >= 10000, icon: 'mount'},
  {id: 'heavy', name: 'Heavy hitter', desc: '100 kg in one set', test: s => s.maxw >= 100, icon: 'trophy'},
  {id: 'pr5', name: 'PR hunter', desc: '5 personal records', test: s => s.prs >= 5, icon: 'star'},
  {id: 'pro', name: 'Protein pro', desc: 'Protein target on 7 days', test: s => s.pdays >= 7, icon: 'target'},
  {id: 'h2o', name: 'Hydrated', desc: 'Water goal on 7 days', test: s => s.wdays >= 7, icon: 'drop'},
  {id: 'snap', name: 'Then and now', desc: '2 progress photos', test: (_, S) => S.PH.length >= 2, icon: 'cam'},
  {
    id: 'ask',
    name: 'Coachable',
    desc: 'Ask the coach 5 questions',
    test: (_, S) => S.CO.filter(c => c.r === 'u').length >= 5,
    icon: 'chat',
  },
];

/* ---------- diet ---------- */

/** Foods the person logged that are not in FOODS, newest first. The 6th item marks them as recent. */
export function recentFoods(S: AppData): (Food | [...Food, 1])[] {
  const seen = new Map<string, [...Food, 1]>();
  for (const k of Object.keys(S.D).sort().reverse())
    for (const m of S.D[k].meals) {
      const n = String(m.n);
      if (!seen.has(n.toLowerCase()) && !FOODS.some(f => f[0] === n))
        seen.set(n.toLowerCase(), [n, +m.k, +m.p, +m.c, +m.f, 1]);
    }
  return [...seen.values()].slice(0, 30);
}

export function nextFoods(S: AppData, k: string) {
  const t = targets(S.P);
  const s = totals(getDay(S, k));
  const lk = t.kcal - s.k;
  const lp = t.p - s.p;
  if (lk <= 50) return [];
  return [...FOODS, ...recentFoods(S)]
    .filter(f => f[1] > 0 && f[1] <= lk + 40 && !/oil|ghee/i.test(f[0]))
    .map(f => ({f, sc: lp > 20 ? (f[2] / f[1]) * 100 : 1 - Math.abs(f[1] - Math.min(lk, 500)) / 500}))
    .sort((a, b) => b.sc - a.sc)
    .slice(0, 4)
    .map(x => x.f);
}

export const mealIdx = (n: string) => {
  const s = String(n).toLowerCase();
  return s.includes('break') ? 0 : s.includes('lunch') ? 1 : s.includes('post') || s.includes('pre') ? 4 : s.includes('dinner') ? 2 : 3;
};

/* ---------- coach ---------- */

/** The data the coach sees, as a compact JSON string. */
export function coachData(S: AppData) {
  const P = S.P;
  const t = targets(P);
  const td = today();
  const days = [...Array(14)].map((_, i) => addDays(td, -i));
  const st = muscleStats(S);
  const ses = sessionFor(P, td);
  const pl = getPlan(P);
  return JSON.stringify({
    today: td,
    weekday: WDN[parse(td).getDay()],
    profile:
      P && P.wt
        ? {
            sex: P.sex,
            age: P.age,
            height_cm: P.ht,
            weight_kg: P.wt,
            goal_weight_kg: P.gw,
            daily_kcal_adjustment: P.goal,
            activity_factor: P.act,
          }
        : 'not set',
    targets: {kcal: t.kcal, protein_g: t.p, carbs_g: t.c, fat_g: t.f, water_l: waterGoal(P)},
    plan: pl
      ? {
          days: pl.wd.map(d => WDN[d]),
          split: pl.split,
          focus: pl.focus,
          today:
            ses === 'rest'
              ? 'rest day'
              : ses
                ? {name: ses.n, exercises: ses.ex.map(([n, m]) => n + ' ' + target(P, n, m).l)}
                : null,
        }
      : 'no plan set',
    last14days: days
      .map(k => {
        const d = getDay(S, k);
        const s = totals(d);
        const g: Record<string, string[]> = {};
        d.sets.forEach(x => (g[x.ex] = g[x.ex] || []).push(x.w + 'kg x' + x.r));
        return {
          date: k,
          kcal: r0(s.k),
          protein_g: r0(s.p),
          water_l: d.water * 0.25,
          weight_kg: d.weight || undefined,
          sets: Object.keys(g).length ? g : undefined,
          supplements_taken: supps(P).filter(x => d.chk[x]),
        };
      })
      .filter(x => x.kcal || x.sets || x.weight_kg),
    weekly_sets_per_muscle: Object.fromEntries(MUS.map(m => [m, +st[m].vol.toFixed(1)])),
    recovery: Object.fromEntries(MUS.filter(m => st[m].rec != null).map(m => [m, st[m].state])),
    bodyweight_history: Object.keys(S.D)
      .sort()
      .filter(k => S.D[k].weight)
      .slice(-10)
      .map(k => [k, S.D[k].weight]),
    eaten_today: totals(getDay(S, td)),
  });
}
