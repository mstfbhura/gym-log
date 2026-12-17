// The rest timer on the Workout page. It lives outside React so it keeps
// running while you look at another page.

import {useSyncExternalStore} from 'react';
import {beep, buzz} from './fx';

type Timer = {len: number; end: number; left: number};

let t: Timer = {len: 0, end: 0, left: 0};
let id: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

function tick() {
  const left = Math.max(0, Math.ceil((t.end - Date.now()) / 1000));
  if (left !== t.left) {
    t = {...t, left};
    emit();
  }
  if (!left && id) {
    clearInterval(id);
    id = null;
    beep();
    buzz(300);
  }
}

/** Start the timer for `sec` seconds; 0 stops it. */
export function startTimer(sec: number) {
  if (id) clearInterval(id);
  id = null;
  t = {len: sec, end: Date.now() + sec * 1000, left: sec};
  if (sec) id = setInterval(tick, 250);
  emit();
}

/** Restart with the last length, if the timer is in use. */
export const restartTimer = () => t.len && startTimer(t.len);

export const useTimer = () =>
  useSyncExternalStore(
    l => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => t,
  );
