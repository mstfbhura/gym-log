// UI state shared across pages: the route, and requests one page makes of
// another (start a live workout, open an exercise in the logger).

import {useSyncExternalStore} from 'react';

export const VIEWS = ['home', 'workout', 'diet', 'progress', 'coach', 'goals'] as const;
export type View = (typeof VIEWS)[number];

export type Route = {view: View; sub: string};

function readRoute(): Route {
  const [v, s] = (location.hash || '#home').slice(1).split('/');
  const view = (VIEWS as readonly string[]).includes(v) ? (v as View) : 'home';
  return {view, sub: s || ''};
}

let route = readRoute();
const routeListeners = new Set<() => void>();
window.addEventListener('hashchange', () => {
  route = readRoute();
  routeListeners.forEach(l => l());
});

export const go = (view: View, sub?: string) => {
  location.hash = '#' + view + (sub ? '/' + sub : '');
};

export const useRoute = () =>
  useSyncExternalStore(
    l => {
      routeListeners.add(l);
      return () => routeListeners.delete(l);
    },
    () => route,
  );

/* ---------- cross-page requests ---------- */

export type LiveRequest = {ex: [string, 0 | 1][]; name: string};

type UIState = {
  /** Exercise to open in the set logger. */
  logEx: {name: string; n: number} | null;
  live: LiveRequest | null;
  /** A coach question asked from another page. */
  ask: {q: string; n: number} | null;
};

let ui: UIState = {logEx: null, live: null, ask: null};
let seq = 0;
const uiListeners = new Set<() => void>();
const setUI = (p: Partial<UIState>) => {
  ui = {...ui, ...p};
  uiListeners.forEach(l => l());
};

export const useUI = () =>
  useSyncExternalStore(
    l => {
      uiListeners.add(l);
      return () => uiListeners.delete(l);
    },
    () => ui,
  );

export const openExercise = (name: string) => {
  setUI({logEx: {name, n: ++seq}});
  go('workout', 'session');
};
export const startLive = (req: LiveRequest) => setUI({live: req});
export const endLive = () => setUI({live: null});
export const askCoach = (q: string) => {
  setUI({ask: {q, n: ++seq}});
  go('coach');
};
export const clearAsk = () => setUI({ask: null});
