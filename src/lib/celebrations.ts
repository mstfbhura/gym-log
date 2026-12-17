// Confetti and a message when something good happens: a level-up, a new
// badge, or today's protein, water, checklist or score goal reached.

import {useEffect, useRef} from 'react';
import {useToast} from '@astryxdesign/core/Toast';
import {BADGES, getDay, levelTitle, lvlOf, score, sessionFor, stats, supps, targets, totals, waterGoal, workoutDone} from './logic';
import {useStore} from './store';
import {today} from './dates';
import {buzz, confetti} from './fx';
import type {AppData} from './types';

function snapshot(S: AppData) {
  const st = stats(S);
  const t = targets(S.P);
  const k = today();
  const d = getDay(S, k);
  const tot = totals(d);
  const ses = sessionFor(S.P, k);
  const checklist =
    supps(S.P).every(x => d.chk[x]) && (ses === 'rest' || workoutDone(S, k)) && tot.p >= t.p;
  return {
    lv: lvlOf(st.xp),
    badges: BADGES.filter(b => b.test(st, S)).map(b => b.id),
    p: tot.p >= t.p,
    w: d.water * 0.25 >= waterGoal(S.P),
    c: checklist,
    sc: score(S, k).total >= 80,
  };
}

export function useCelebrations() {
  const {S} = useStore();
  const showToast = useToast();
  const last = useRef<ReturnType<typeof snapshot> | null>(null);
  useEffect(() => {
    const now = snapshot(S);
    const was = last.current;
    last.current = now;
    if (!was) return;
    const nb = now.badges.filter(b => !was.badges.includes(b));
    const msg =
      now.lv > was.lv
        ? `Level up! Level ${now.lv} · ${levelTitle(now.lv)}`
        : nb.length
          ? `Badge unlocked: ${BADGES.find(b => b.id === nb[0])!.name}`
          : now.c && !was.c
            ? 'Daily checklist complete!'
            : now.p && !was.p
              ? 'Protein target hit!'
              : now.w && !was.w
                ? 'Water goal reached!'
                : now.sc && !was.sc
                  ? 'Score 80+. Strong day!'
                  : '';
    if (msg) {
      confetti();
      buzz([30, 60, 30]);
      showToast({body: msg, uniqueID: 'celebrate'});
    }
  }, [S, showToast]);
}
