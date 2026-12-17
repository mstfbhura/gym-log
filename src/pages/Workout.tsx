import {useEffect, useMemo, useState} from 'react';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Icon} from '@astryxdesign/core/Icon';
import {Token} from '@astryxdesign/core/Token';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Selector} from '@astryxdesign/core/Selector';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {TextInput} from '@astryxdesign/core/TextInput';
import {ToggleButton} from '@astryxdesign/core/ToggleButton';
import {List, ListItem} from '@astryxdesign/core/List';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Divider} from '@astryxdesign/core/Divider';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {HStack, VStack, StackItem} from '@astryxdesign/core/Stack';
import {Dumbbell, Plus, Trash2} from 'lucide-react';
import {EXDB, FOC, MUS, SPL, SPLN, TPL, WD, WDN, autoSplit} from '../lib/data';
import {addDays, cap, fmtD, mmss, parse, r0, today, uid} from '../lib/dates';
import {
  e1,
  getDay,
  getPlan,
  history,
  isMain,
  isPR,
  muscleStats,
  musLabel,
  sessionDone,
  sessionFor,
  sessionSets,
  suggestion,
  sugText,
  target,
} from '../lib/logic';
import {useStore} from '../lib/store';
import {go, openExercise, startLive, useRoute, useUI} from '../lib/ui';
import {restartTimer, startTimer, useTimer} from '../lib/timer';
import {buzz, confetti} from '../lib/fx';
import {MuscleMap, STATE_COLOR, volColor} from '../components/MuscleMap';
import type {AppData, Plan} from '../lib/types';

const TABS = [
  ['session', 'Session'],
  ['plan', 'Plan'],
  ['muscles', 'Muscles'],
  ['library', 'Library'],
] as const;

/** Every exercise name: the library plus any the person typed before. */
function exerciseNames(S: AppData) {
  const n = new Set(Object.keys(EXDB));
  for (const k in S.D) for (const s of S.D[k].sets) n.add(s.ex);
  return [...n].sort((a, b) => a.localeCompare(b));
}

/* ---------- session ---------- */

function RestTimer() {
  const t = useTimer();
  return (
    <Card>
      <VStack gap={2}>
        <HStack hAlign="between" vAlign="center">
          <Heading level={2}>Rest timer</Heading>
          <Text size="2xl" weight="bold" hasTabularNumbers color={t.len && !t.left ? 'accent' : 'primary'}>
            {!t.len ? '0:00' : t.left ? mmss(t.left) : 'Go'}
          </Text>
        </HStack>
        <HStack gap={1} wrap="wrap">
          {[60, 90, 120, 180].map(s => (
            <ToggleButton
              key={s}
              size="sm"
              label={s < 120 ? `${s} s` : `${s / 60} min`}
              isPressed={t.len === s}
              onPressedChange={() => startTimer(s)}
            />
          ))}
          {t.len > 0 && <Button size="sm" variant="ghost" label="Stop" onClick={() => startTimer(0)} />}
        </HStack>
        <Text type="supporting" color="secondary">
          Restarts each time you add a set.
        </Text>
      </VStack>
    </Card>
  );
}

function Session() {
  const {S, cur, update, updateWithUndo, dayOf, toast} = useStore();
  const {logEx} = useUI();
  const [ex, setEx] = useState('');
  const [w, setW] = useState<number | null>(null);
  const [r, setR] = useState<number | null>(null);
  const [custom, setCustom] = useState('');
  const [qplan, setQplan] = useState<string[]>([]);
  const [qname, setQname] = useState('');
  const ses = sessionFor(S.P, cur);
  const d = getDay(S, cur);
  const names = useMemo(() => exerciseNames(S), [S]);

  const select = (n: string) => {
    setEx(n);
    const sg = suggestion(S, n, isMain(n), cur);
    if (typeof sg === 'object') {
      setW(sg.w);
      setR(sg.r);
    } else {
      setW(null);
      setR(target(S.P, n, isMain(n)).hi);
    }
  };

  // Another page asked to log this exercise.
  useEffect(() => {
    if (logEx) select(logEx.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logEx]);

  const addSet = (name: string, weight: number | null, reps: number | null) => {
    const exName = name.trim().slice(0, 60);
    const wt = +(weight ?? NaN);
    const rp = r0(reps);
    if (!exName || !(wt >= 0) || !(rp > 0)) {
      toast('Enter exercise, weight and reps');
      return;
    }
    const id = uid();
    const pr = isPR(S, exName, wt, rp, id);
    const k0 = cur;
    updateWithUndo(
      D => {
        dayOf(D, k0).sets.push({id, ex: exName, w: wt, r: rp, at: Date.now()});
      },
      pr ? `New PR! ${exName} ${wt} kg × ${rp}` : `${exName}: ${wt} × ${rp}`,
    );
    restartTimer();
    buzz(20);
    if (pr) confetti();
  };

  const h = ex ? history(S, ex, cur) : null;
  const groups: Record<string, typeof d.sets> = {};
  d.sets.forEach(s => (groups[s.ex] = groups[s.ex] || []).push(s));

  return (
    <Grid columns={{minWidth: 340}} gap={4} align="start">
      <VStack gap={4}>
        <Card>
          {!ses ? (
            <VStack gap={2} align="start">
              <Heading level={2}>No plan yet</Heading>
              <Text color="secondary">
                Pick your training days and split, and each day shows its session here with target sets, reps and the
                weight to use.
              </Text>
              <Button label="Set up my plan" size="sm" onClick={() => go('workout', 'plan')} />
            </VStack>
          ) : ses === 'rest' ? (
            <VStack gap={2}>
              <Heading level={2}>Rest day</Heading>
              <Text color="secondary">
                Recovery is when muscle is built. Want to train anyway? Use a quick template below.
              </Text>
            </VStack>
          ) : (
            <VStack gap={3}>
              <HStack hAlign="between" vAlign="center">
                <Heading level={2}>{ses.n}</Heading>
                <Text color="secondary" hasTabularNumbers>
                  {sessionDone(S.P, ses, d)}/{sessionSets(S.P, ses)} sets
                </Text>
              </HStack>
              <Text type="supporting" color="secondary">
                {musLabel(ses.ex)} · choose an exercise to log it
              </Text>
              <Button label="Start live workout" variant="primary" onClick={() => startLive({ex: ses.ex, name: ses.n})} />
              <List hasDividers edge="flush">
                {ses.ex.map(([n, m]) => {
                  const t = target(S.P, n, m);
                  const done = d.sets.filter(x => x.ex === n).length;
                  return (
                    <ListItem
                      key={n}
                      isSelected={ex === n}
                      onClick={() => select(n)}
                      label={n}
                      description={
                        <VStack gap={1}>
                          <Text type="supporting" color="secondary">
                            {done}/{t.s} · {t.l}
                          </Text>
                          <Text type="supporting" color="accent">
                            {sugText(suggestion(S, n, m, cur))}
                          </Text>
                          <ProgressBar label={`${n} sets done`} isLabelHidden value={done} max={t.s} />
                        </VStack>
                      }
                    />
                  );
                })}
              </List>
              <Button
                label={d.chk.workout ? 'Workout complete' : 'Finish workout'}
                icon={d.chk.workout ? <Icon icon="check" /> : undefined}
                onClick={() =>
                  update(D => {
                    const x = dayOf(D, cur);
                    x.chk.workout = !x.chk.workout;
                    if (x.chk.workout) confetti();
                  })
                }
              />
            </VStack>
          )}
        </Card>

        <Card>
          <VStack gap={3}>
            <Heading level={2}>Quick templates</Heading>
            <Text type="supporting" color="secondary">
              An extra session outside your plan.
            </Text>
            <HStack gap={1} wrap="wrap">
              {Object.keys(TPL).map(n => (
                <Token
                  key={n}
                  label={n}
                  color={qname === n ? 'green' : 'default'}
                  onClick={() => {
                    setQplan(TPL[n]);
                    setQname(n);
                    select(TPL[n][0]);
                  }}
                />
              ))}
            </HStack>
            {qplan.length > 0 && (
              <>
                <Divider />
                <HStack gap={1} wrap="wrap">
                  {qplan.map(e => (
                    <Token key={e} label={e} color={ex === e ? 'green' : 'default'} onClick={() => select(e)} />
                  ))}
                </HStack>
                <Button
                  label={`Start live: ${qname}`}
                  size="sm"
                  onClick={() => startLive({ex: qplan.map(e => [e, isMain(e)]), name: qname})}
                />
              </>
            )}
          </VStack>
        </Card>
      </VStack>

      <VStack gap={4}>
        <Card>
          <VStack gap={3}>
            <Heading level={2}>Log a set</Heading>
            <Selector
              label="Exercise"
              options={names}
              value={ex || undefined}
              onChange={v => v && select(v)}
              hasSearch
              placeholder="Choose an exercise"
              width="100%"
            />
            <HStack gap={2}>
              <TextInput
                label="Or a new exercise"
                value={custom}
                onChange={setCustom}
                placeholder="e.g. Hip thrust"
                onEnter={() => custom.trim() && (select(custom.trim()), setCustom(''))}
                width="100%"
              />
            </HStack>
            <Text type="supporting" color="secondary">
              {h
                ? `Last time (${fmtD(h.k)}): ${h.s.map(x => x.w + '×' + x.r).join(', ')}`
                : ex
                  ? 'First time logging this exercise.'
                  : 'Pick an exercise from your session, a template or the library.'}
            </Text>
            <Grid columns={2} gap={2}>
              <NumberInput label="Weight" units="kg" value={w} onChange={setW} min={0} step={2.5} hasNumberSteppers />
              <NumberInput label="Reps" value={r} onChange={setR} min={1} step={1} isIntegerOnly hasNumberSteppers />
            </Grid>
            <Button
              label={ex ? `Add set · ${ex}` : 'Add set'}
              variant="primary"
              isDisabled={!ex}
              onClick={() => addSet(ex, w, r)}
            />
          </VStack>
        </Card>

        <RestTimer />

        <Card>
          {Object.keys(groups).length ? (
            <VStack gap={3}>
              <Heading level={2}>Logged {cur === today() ? 'today' : 'this day'}</Heading>
              {Object.entries(groups).map(([n, g]) => (
                <VStack key={n} gap={1}>
                  <HStack hAlign="between" vAlign="center">
                    <Text weight="semibold">{n}</Text>
                    <Text type="supporting" color="secondary">
                      {g.length} sets · {r0(g.reduce((a, x) => a + x.w * x.r, 0)).toLocaleString()} kg
                    </Text>
                  </HStack>
                  <HStack gap={1} wrap="wrap" vAlign="center">
                    {g.map(s => (
                      <Token
                        key={s.id}
                        label={`${s.w} × ${s.r}`}
                        onRemove={() =>
                          updateWithUndo(D => {
                            const x = dayOf(D, cur);
                            x.sets = x.sets.filter(y => y.id !== s.id);
                          }, 'Set removed')
                        }
                      />
                    ))}
                    <Button
                      size="sm"
                      variant="ghost"
                      label="Same again"
                      icon={<Icon icon={Plus} />}
                      onClick={() => {
                        const last = g[g.length - 1];
                        addSet(n, last.w, last.r);
                      }}
                    />
                  </HStack>
                </VStack>
              ))}
            </VStack>
          ) : (
            <EmptyState isCompact title="No sets yet" description="Your logged sets show here." icon={<Icon icon={Dumbbell} />} />
          )}
        </Card>
      </VStack>
    </Grid>
  );
}

/* ---------- plan ---------- */

function PlanTab() {
  const {S, cur, update} = useStore();
  const pl: Plan = {wd: [], focus: 'muscle', split: 'Push / pull / legs', ...(S.P?.plan || {})};
  const [pick, setPick] = useState<Record<number, string | null>>({});

  const savePlan = (ch: Partial<Plan>) =>
    update(D => {
      D.P = D.P || {kind: 'profile'};
      const next: Plan = {wd: [], split: 'Push / pull / legs', focus: 'muscle', auto: true, ...(D.P.plan || {}), ...ch};
      if (next.auto) next.split = autoSplit(next.wd.length);
      D.P.plan = next;
    });
  const customEdit = (fn: (c: NonNullable<Plan['custom']>) => void) =>
    update(D => {
      D.P = D.P || {kind: 'profile'};
      D.P.plan = D.P.plan || {wd: [], split: 'Custom', focus: 'muscle'};
      D.P.plan.custom = D.P.plan.custom || [];
      fn(D.P.plan.custom);
    });

  const ws = addDays(cur, -((parse(cur).getDay() + 6) % 7));
  const f = FOC[pl.focus] || FOC.muscle;

  return (
    <Grid columns={{minWidth: 340}} gap={4} align="start">
      <Card>
        <VStack gap={3}>
          <Heading level={2}>Your plan</Heading>
          <VStack gap={1}>
            <Text type="label">Training days</Text>
            <HStack gap={1} wrap="wrap">
              {WD.map(d => (
                <ToggleButton
                  key={d}
                  size="sm"
                  label={WDN[d]}
                  isPressed={pl.wd.includes(d)}
                  onPressedChange={on => savePlan({wd: on ? [...pl.wd, d] : pl.wd.filter(x => x !== d)})}
                />
              ))}
            </HStack>
          </VStack>
          <Selector
            label="Split"
            options={Object.keys(SPL).map(k => ({value: k, label: SPLN[k]}))}
            value={pl.split}
            onChange={v => {
              if (!v) return;
              const ch: Partial<Plan> = {split: v, auto: false};
              if (v === 'Custom' && !pl.custom?.length) ch.custom = [{n: 'Day 1', ex: []}];
              savePlan(ch);
            }}
            description={pl.auto ? 'Picked for your number of days. Choose one to change it.' : undefined}
          />
          <Selector
            label="Focus"
            options={Object.entries(FOC).map(([k, v]) => ({value: k, label: v[0]}))}
            value={pl.focus}
            onChange={v => v && savePlan({focus: v})}
          />

          {pl.split === 'Custom' && (
            <VStack gap={3}>
              <Divider />
              <Heading level={3}>Your custom days</Heading>
              <Text type="supporting" color="secondary">
                Days repeat in order across your training days.
              </Text>
              {(pl.custom || []).map((c, i) => (
                <Card key={i} variant="muted" padding={3}>
                  <VStack gap={2}>
                    <HStack gap={2} vAlign="end">
                      <StackItem size="fill">
                        <TextInput
                          label="Day name"
                          value={c.n}
                          onChange={v => customEdit(cs => (cs[i].n = v.slice(0, 40)))}
                          width="100%"
                        />
                      </StackItem>
                      <IconButton
                        label={`Delete ${c.n}`}
                        variant="ghost"
                        icon={<Icon icon={Trash2} />}
                        onClick={() => customEdit(cs => cs.splice(i, 1))}
                      />
                    </HStack>
                    <HStack gap={1} wrap="wrap">
                      {c.ex.length ? (
                        c.ex.map((e, j) => (
                          <Token key={e} label={e} onRemove={() => customEdit(cs => cs[i].ex.splice(j, 1))} />
                        ))
                      ) : (
                        <Text color="secondary">No exercises yet</Text>
                      )}
                    </HStack>
                    <HStack gap={2} vAlign="end">
                      <StackItem size="fill">
                        <Selector
                          label="Exercise to add"
                          options={Object.keys(EXDB)}
                          value={pick[i] ?? undefined}
                          onChange={v => setPick(p => ({...p, [i]: v}))}
                          hasSearch
                          width="100%"
                        />
                      </StackItem>
                      <Button
                        label="Add"
                        isDisabled={!pick[i]}
                        onClick={() => {
                          const v = pick[i]!;
                          customEdit(cs => {
                            if (!cs[i].ex.includes(v)) cs[i].ex.push(v);
                          });
                          setPick(p => ({...p, [i]: null}));
                        }}
                      />
                    </HStack>
                  </VStack>
                </Card>
              ))}
              <Button
                label="Add a day"
                icon={<Icon icon={Plus} />}
                onClick={() => customEdit(cs => cs.push({n: 'Day ' + (cs.length + 1), ex: []}))}
              />
            </VStack>
          )}
        </VStack>
      </Card>

      <Card>
        <VStack gap={3}>
          <Heading level={2}>This week</Heading>
          {getPlan(S.P) ? (
            <>
              <List hasDividers edge="flush" density="compact">
                {[...Array(7)].map((_, i) => {
                  const k = addDays(ws, i);
                  const s = sessionFor(S.P, k);
                  const dn = getDay(S, k).sets.length;
                  return (
                    <ListItem
                      key={k}
                      isSelected={k === cur}
                      startContent={
                        <Text weight="semibold" hasTabularNumbers>
                          {WDN[parse(k).getDay()]}
                        </Text>
                      }
                      label={!s ? 'Add exercises to your custom days' : s === 'rest' ? 'Rest' : s.n}
                      description={s && s !== 'rest' ? musLabel(s.ex) : undefined}
                      endContent={
                        dn ? (
                          <Text type="supporting" color="secondary">
                            {dn} sets
                          </Text>
                        ) : undefined
                      }
                    />
                  );
                })}
              </List>
              <Text type="supporting" color="secondary">
                {pl.wd.length} days a week · {f[0]}: main lifts {f[1][0]} × {f[1][1]}–{f[1][2]}, accessories {f[2][0]} ×{' '}
                {f[2][1]}–{f[2][2]}. Each set, aim for the top of the rep range; when you hit it on every set, the
                weight goes up next time.
              </Text>
            </>
          ) : (
            <EmptyState isCompact title="Pick your training days" description="Your week appears here." />
          )}
        </VStack>
      </Card>
    </Grid>
  );
}

/* ---------- muscles ---------- */

function Swatch({color}: {color: string}) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <circle cx="6" cy="6" r="6" fill={color} />
    </svg>
  );
}

function Muscles() {
  const {S} = useStore();
  const [mode, setMode] = useState<'rec' | 'vol'>('rec');
  const [sel, setSel] = useState('chest');
  const st = useMemo(() => muscleStats(S), [S]);
  const s = st[sel];
  const exs = Object.entries(EXDB)
    .filter(([, e]) => e[0].includes(sel) || e[1].includes(sel))
    .sort((a, b) => +b[1][0].includes(sel) - +a[1][0].includes(sel));
  const advice =
    s.vol < 10
      ? `Under the 10 to 20 weekly sets most lifters need to grow this muscle. Add about ${Math.ceil(10 - s.vol)} more sets this week.`
      : s.vol > 20
        ? 'High volume this week. Make sure you are recovering between sessions.'
        : 'Weekly volume is in the growth range.';
  const key: [string, string][] =
    mode === 'rec'
      ? [
          [STATE_COLOR.Ready, 'Ready'],
          [STATE_COLOR.Recovering, 'Recovering'],
          [STATE_COLOR.Fatigued, 'Fatigued'],
          [STATE_COLOR.Fresh, 'Not trained in 2 weeks'],
        ]
      : [
          [volColor(0), 'No sets'],
          [volColor(5), 'Under 10 sets'],
          [volColor(15), '10 to 20 sets'],
          [volColor(25), 'Over 20'],
        ];

  return (
    <Grid columns={{minWidth: 340}} gap={4} align="start">
      <Card>
        <VStack gap={3}>
          <SegmentedControl label="Map shows" value={mode} onChange={v => setMode(v as 'rec' | 'vol')} layout="fill">
            <SegmentedControlItem value="rec" label="Recovery" />
            <SegmentedControlItem value="vol" label="Sets this week" />
          </SegmentedControl>
          <MuscleMap stats={st} mode={mode} selected={sel} onSelect={setSel} />
          <HStack gap={3} wrap="wrap" hAlign="center">
            {key.map(([c, l]) => (
              <HStack key={l} gap={1} vAlign="center">
                <Swatch color={c} />
                <Text type="supporting" color="secondary">
                  {l}
                </Text>
              </HStack>
            ))}
          </HStack>
          <Selector
            label="Muscle"
            options={MUS.map(m => ({value: m, label: cap(m)}))}
            value={sel}
            onChange={v => v && setSel(v)}
          />
        </VStack>
      </Card>
      <Card>
        <VStack gap={3}>
          <HStack hAlign="between" vAlign="center">
            <Heading level={2}>{cap(sel)}</Heading>
            <Token label={s.state} size="sm" />
          </HStack>
          <Grid columns={3} gap={2}>
            {(
              [
                [String(+s.vol.toFixed(1)), 'sets this week'],
                [s.rec == null ? '–' : s.rec + '%', 'recovered'],
                [s.lastK ? fmtD(s.lastK) : '–', 'last trained'],
              ] as const
            ).map(([v, l]) => (
              <VStack key={l} gap={0.5}>
                <Text size="xl" weight="bold" hasTabularNumbers>
                  {v}
                </Text>
                <Text type="supporting" color="secondary">
                  {l}
                </Text>
              </VStack>
            ))}
          </Grid>
          <Text color="secondary">
            {advice} Secondary work counts as half a set; recovery is an estimate.
          </Text>
          <Heading level={3}>Exercises</Heading>
          <List hasDividers edge="flush" density="compact">
            {exs.map(([n, e]) => (
              <ListItem
                key={n}
                label={n}
                description={e[0].includes(sel) ? 'Primary' : 'Secondary'}
                endContent={<Button size="sm" label="Log" onClick={() => openExercise(n)} />}
              />
            ))}
          </List>
        </VStack>
      </Card>
    </Grid>
  );
}

/* ---------- library ---------- */

function Library() {
  const {S} = useStore();
  const [q, setQ] = useState('');
  const [mus, setMus] = useState('');
  const list = Object.entries(EXDB).filter(
    ([n, e]) => (!q || n.toLowerCase().includes(q.trim().toLowerCase())) && (!mus || e[0].includes(mus) || e[1].includes(mus)),
  );
  const best = (n: string) => {
    let b: {w: number; r: number} | null = null;
    for (const k in S.D) for (const s of S.D[k].sets) if (s.ex === n && (!b || e1(s.w, s.r) > e1(b.w, b.r))) b = s;
    return b;
  };
  return (
    <VStack gap={3}>
      <Grid columns={{minWidth: 240}} gap={2}>
        <TextInput label="Search exercises" isLabelHidden placeholder="Search exercises" startIcon="search" value={q} onChange={setQ} hasClear />
        <Selector
          label="Muscle"
          isLabelHidden
          options={[{value: '', label: 'All muscles'}, ...MUS.map(m => ({value: m, label: cap(m)}))]}
          value={mus}
          onChange={v => setMus(v ?? '')}
        />
      </Grid>
      <Card padding={2}>
        {list.length ? (
          <VStack gap={0}>
            {list.map(([n, e], i) => {
              const b = best(n);
              return (
                <VStack key={n} gap={0}>
                  {i > 0 && <Divider />}
                  <Collapsible
                    defaultIsOpen={false}
                    trigger={
                      <VStack gap={0.5} paddingBlock={1}>
                        <Text weight="semibold">{n}</Text>
                        <Text type="supporting" color="secondary">
                          {e[0].map(cap).join(', ')}
                          {e[2] ? ' · compound' : ''}
                        </Text>
                      </VStack>
                    }>
                    <VStack gap={2} paddingBlockEnd={2}>
                      <HStack gap={1} wrap="wrap">
                        {e[0].map(m => (
                          <Token key={m} size="sm" color="green" label={cap(m)} />
                        ))}
                        {e[1].map(m => (
                          <Token key={m} size="sm" label={cap(m)} />
                        ))}
                      </HStack>
                      <List listStyle="decimal" density="compact">
                        {e[3].split(/(?<=\.)\s+/).map(x => (
                          <ListItem key={x} label={x} />
                        ))}
                      </List>
                      <Text type="supporting" color="secondary">
                        {b ? `Your best: ${b.w} kg × ${b.r} (est. 1RM ${e1(b.w, b.r).toFixed(1)} kg)` : 'Not logged yet'}
                      </Text>
                      <HStack>
                        <Button size="sm" label="Log this exercise" onClick={() => openExercise(n)} />
                      </HStack>
                    </VStack>
                  </Collapsible>
                </VStack>
              );
            })}
          </VStack>
        ) : (
          <EmptyState isCompact title="No exercises match" description="Try another search or muscle." />
        )}
      </Card>
    </VStack>
  );
}

export default function Workout() {
  const {sub} = useRoute();
  const tab = TABS.some(t => t[0] === sub) ? sub : 'session';
  return (
    <VStack gap={4}>
      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
        <Heading level={1} type="display-3">Workout</Heading>
        <SegmentedControl label="Workout section" value={tab} onChange={v => go('workout', v)}>
          {TABS.map(([v, l]) => (
            <SegmentedControlItem key={v} value={v} label={l} />
          ))}
        </SegmentedControl>
      </HStack>
      {tab === 'session' && <Session />}
      {tab === 'plan' && <PlanTab />}
      {tab === 'muscles' && <Muscles />}
      {tab === 'library' && <Library />}
    </VStack>
  );
}
