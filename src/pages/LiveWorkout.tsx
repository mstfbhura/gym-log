// Full-screen guided workout: one exercise at a time, big steppers, rest
// countdown between sets, and a summary at the end.

import {useEffect, useRef, useState} from 'react';
import * as stylex from '@stylexjs/stylex';
import {Dialog} from '@astryxdesign/core/Dialog';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Icon} from '@astryxdesign/core/Icon';
import {Token} from '@astryxdesign/core/Token';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {List, ListItem} from '@astryxdesign/core/List';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {HStack, VStack, StackItem} from '@astryxdesign/core/Stack';
import {EXDB} from '../lib/data';
import {cap, mmss, r0, uid} from '../lib/dates';
import {e1, getDay, isPR, suggestion, sugText, target} from '../lib/logic';
import {useStore} from '../lib/store';
import {endLive, useUI} from '../lib/ui';
import {useTimer} from '../lib/timer';
import {beep, buzz, confetti, unlockAudio} from '../lib/fx';
import {Ring} from '../components/visuals';

const styles = stylex.create({column: {marginInline: 'auto'}});

type Vals = Record<string, {w: number; r: number}>;

function useNow(isOn: boolean, ms: number) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!isOn) return;
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [isOn, ms]);
  return now;
}

export default function LiveWorkout() {
  const {live} = useUI();
  const {S, cur, update, dayOf, toast} = useStore();
  const timer = useTimer();
  const [i, setI] = useState(0);
  const [start, setStart] = useState(0);
  const [vals, setVals] = useState<Vals>({});
  const [isSum, setSum] = useState(false);
  const [rest, setRest] = useState<{end: number; total: number; next: string} | null>(null);
  const now = useNow(!!live, rest ? 200 : 1000);
  const restDone = useRef(false);

  const d = getDay(S, cur);
  const doneOf = (n: string) => d.sets.filter(x => x.ex === n).length;
  const list = live?.ex || [];

  const initVals = (idx: number, v: Vals) => {
    const [n, m] = list[idx];
    if (v[n]) return v;
    const td = d.sets.filter(x => x.ex === n);
    if (td.length) return {...v, [n]: {w: td[td.length - 1].w, r: td[td.length - 1].r}};
    const sg = suggestion(S, n, m, cur);
    return {...v, [n]: typeof sg === 'object' ? {w: sg.w, r: sg.r} : {w: 0, r: target(S.P, n, m).hi}};
  };
  const goTo = (idx: number) => {
    setI(idx);
    setVals(v => initVals(idx, v));
  };

  // A new live workout was requested.
  useEffect(() => {
    if (!live) return;
    unlockAudio();
    let idx = live.ex.findIndex(([n, m]) => doneOf(n) < target(S.P, n, m).s);
    if (idx < 0) idx = 0;
    setStart(Date.now());
    setSum(false);
    setRest(null);
    setVals({});
    goTo(idx);
    buzz(20);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);

  // Rest finished.
  const restLeft = rest ? Math.max(0, (rest.end - now) / 1000) : 0;
  useEffect(() => {
    if (rest && restLeft <= 0 && !restDone.current) {
      restDone.current = true;
      setRest(null);
      beep();
      buzz([200, 100, 200]);
    }
  }, [rest, restLeft]);

  if (!live || !list.length) return null;

  const close = () => {
    setRest(null);
    endLive();
  };
  const tryClose = () => {
    if (rest) return setRest(null);
    const any = d.sets.some(x => (x.at || 0) >= start);
    if (isSum || !any) close();
    else setSum(true);
  };

  const completeSet = () => {
    const [n, m] = list[i];
    const v = vals[n];
    const t = target(S.P, n, m);
    const id = uid();
    const pr = isPR(S, n, v.w, v.r, id);
    update(D => {
      dayOf(D, cur).sets.push({id, ex: n, w: v.w, r: v.r, at: Date.now()});
    });
    buzz(20);
    if (pr) {
      confetti();
      toast(`New PR! ${n} ${v.w} kg × ${v.r}`);
    }
    // Counts after this set.
    const after = (x: string) => doneOf(x) + (x === n ? 1 : 0);
    const left = list.findIndex(([a, b]) => after(a) < target(S.P, a, b).s);
    if (left < 0) {
      setSum(true);
      confetti();
      toast('Every set done!');
      return;
    }
    let next: string;
    if (after(n) >= t.s) {
      let j = list.findIndex(([a, b], k) => k > i && after(a) < target(S.P, a, b).s);
      if (j < 0) j = left;
      goTo(j);
      next = `Next up: ${list[j][0]}`;
    } else next = `Next: set ${after(n) + 1} of ${t.s}`;
    const sec = timer.len || (m ? 150 : 90);
    restDone.current = false;
    setRest({end: Date.now() + sec * 1000, total: sec, next});
  };

  const elapsed = Math.max(0, Math.floor((now - start) / 1000));
  const [n, m] = list[i];
  const t = target(S.P, n, m);
  const done = doneOf(n);
  const v = vals[n] || {w: 0, r: t.hi};
  const e = EXDB[n];
  const setV = (k: 'w' | 'r', x: number) => setVals(o => ({...o, [n]: {...v, [k]: Math.max(k === 'r' ? 1 : 0, +(+x || 0).toFixed(1))}}));

  let body;
  if (rest) {
    const sec = Math.ceil(restLeft);
    body = (
      <VStack gap={4} align="center" hAlign="center" height="100%">
        <Text type="label" color="secondary">
          Rest
        </Text>
        <Ring value={restLeft / rest.total} size={240} stroke={8} label={`Rest, ${mmss(sec)} left`}>
          <Text size="4xl" weight="bold" hasTabularNumbers>
            {mmss(sec)}
          </Text>
        </Ring>
        <Text size="lg">{rest.next}</Text>
        <HStack gap={2}>
          <Button label="+15 s" onClick={() => setRest(r => r && {...r, end: r.end + 15000, total: r.total + 15})} />
          <Button label="Skip rest" variant="primary" onClick={() => setRest(null)} />
        </HStack>
      </VStack>
    );
  } else if (isSum) {
    const ss = d.sets.filter(x => (x.at || 0) >= start);
    const vol = ss.reduce((a, x) => a + x.w * x.r, 0);
    const mins = Math.max(1, Math.round((now - start) / 6e4));
    let prs = 0;
    for (const s of ss) {
      let b = 0;
      let c = 0;
      for (const k in S.D)
        for (const x of S.D[k].sets)
          if (x.ex === s.ex && (x.at || 0) < (s.at || 0)) {
            c++;
            b = Math.max(b, e1(x.w, x.r));
          }
      if (c && e1(s.w, s.r) > b) prs++;
    }
    const cells: [string | number, string][] = [
      [mins, 'minutes'],
      [ss.length, 'sets'],
      [r0(vol).toLocaleString(), 'kg lifted'],
      [prs, 'PRs'],
      [new Set(ss.map(x => x.ex)).size, 'exercises'],
      ['+' + (ss.length * 10 + prs * 25 + (ss.length ? 50 : 0)), 'XP'],
    ];
    body = (
      <VStack gap={4}>
        <HStack>
          <Token label="Session summary" size="sm" />
        </HStack>
        <Heading level={2} type="display-3">
          {ss.length ? 'Workout done.' : 'No sets yet.'}
        </Heading>
        <Text color="secondary">
          {ss.length
            ? prs
              ? `You set ${prs} personal record${prs > 1 ? 's' : ''}. That is how muscle gets built.`
              : 'Every session counts. Beat these numbers next time.'
            : 'Log at least one set, or close to leave.'}
        </Text>
        <Grid columns={3} gap={3}>
          {cells.map(([a, b]) => (
            <VStack key={b} gap={0.5}>
              <Text size="2xl" weight="bold" hasTabularNumbers>
                {a}
              </Text>
              <Text type="supporting" color="secondary">
                {b}
              </Text>
            </VStack>
          ))}
        </Grid>
        {ss.length ? (
          <Button
            label="Finish workout"
            variant="primary"
            size="lg"
            onClick={() => {
              update(D => {
                dayOf(D, cur).chk.workout = true;
              });
              confetti();
              toast('Workout complete. Great work.');
              close();
            }}
          />
        ) : (
          <Button label="Close" variant="primary" size="lg" onClick={close} />
        )}
        <Button label="Back to sets" onClick={() => setSum(false)} />
      </VStack>
    );
  } else {
    body = (
      <VStack gap={4}>
        <VStack gap={1} align="start">
          <Token label={`Exercise ${i + 1} of ${list.length}`} size="sm" />
          <Heading level={2} type="display-3">
            {n}
          </Heading>
          <Text color="secondary">
            {e ? e[0].map(cap).join(' · ') + ' · ' : ''}target {t.l}
          </Text>
          <Text color="accent" weight="medium">
            {sugText(suggestion(S, n, m, cur))}
          </Text>
        </VStack>
        <HStack gap={1} wrap="wrap">
          {[...Array(Math.max(t.s, done))].map((_, j) => (
            <Token key={j} size="sm" label={`Set ${j + 1}`} color={j < done ? 'green' : j === done ? 'blue' : 'default'} icon={j < done ? <Icon icon="check" /> : undefined} />
          ))}
        </HStack>
        <Grid columns={2} gap={3}>
          <NumberInput label="Weight" units="kg" size="lg" value={v.w} onChange={x => setV('w', x)} min={0} step={2.5} hasNumberSteppers />
          <NumberInput label="Reps" size="lg" value={v.r} onChange={x => setV('r', x)} min={1} step={1} isIntegerOnly hasNumberSteppers />
        </Grid>
        {e && (
          <Collapsible defaultIsOpen={false} trigger={<Text color="secondary">How to do it</Text>}>
            <List listStyle="decimal" density="compact">
              {e[3].split(/(?<=\.)\s+/).map(x => (
                <ListItem key={x} label={x} />
              ))}
            </List>
          </Collapsible>
        )}
        <Button label={`Complete set ${done + 1} · ${v.w} kg × ${v.r}`} variant="primary" size="lg" onClick={completeSet} />
        <HStack gap={2}>
          <StackItem size="fill">
            <Button label="Previous" width="100%" icon={<Icon icon="chevronLeft" />} isDisabled={i === 0} onClick={() => goTo(Math.max(0, i - 1))} />
          </StackItem>
          <StackItem size="fill">
            <Button
              label={i < list.length - 1 ? 'Next exercise' : 'Summary'}
              width="100%"
              endContent={<Icon icon="chevronRight" />}
              onClick={() => (i < list.length - 1 ? goTo(i + 1) : setSum(true))}
            />
          </StackItem>
        </HStack>
      </VStack>
    );
  }

  const doneCount = list.filter(([a, b]) => doneOf(a) >= target(S.P, a, b).s).length;

  return (
    <Dialog isOpen variant="fullscreen" purpose="form" onOpenChange={o => !o && tryClose()} padding={0}>
      <VStack gap={0} height="100%">
        <HStack gap={3} vAlign="center" paddingInline={4} paddingBlock={3}>
          <StackItem size="fill">
            <VStack gap={0.5}>
              <Text weight="semibold">{live.name}</Text>
              <Text type="supporting" color="secondary" hasTabularNumbers>
                {mmss(elapsed)} · {doneCount} of {list.length} exercises done
              </Text>
            </VStack>
          </StackItem>
          <IconButton label={isSum ? 'Close' : 'End workout'} variant="ghost" icon={<Icon icon="close" />} onClick={tryClose} />
        </HStack>
        <ProgressBar label="Exercises done" isLabelHidden value={doneCount} max={list.length} />
        <StackItem size="fill" isScrollable>
          <VStack padding={4} maxWidth={560} width="100%" xstyle={styles.column}>
            {body}
          </VStack>
        </StackItem>
      </VStack>
    </Dialog>
  );
}
