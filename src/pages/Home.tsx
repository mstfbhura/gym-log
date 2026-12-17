import {Card} from '@astryxdesign/core/Card';
import {List, ListItem} from '@astryxdesign/core/List';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Divider} from '@astryxdesign/core/Divider';
import {Theme} from '@astryxdesign/core/theme';
import {themes, defaultThemeSlug} from '../astryx-themes';
import {isAIOn, useAI} from '../lib/ai';
import {Token} from '@astryxdesign/core/Token';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {HStack, VStack, StackItem} from '@astryxdesign/core/Stack';
import {WDN} from '../lib/data';
import {addDays, fmtD, parse, r0, today} from '../lib/dates';
import {
  getDay,
  levelTitle,
  lvlOf,
  lvlStart,
  musLabel,
  score,
  sessionDone,
  sessionFor,
  sessionSets,
  stats,
  streak,
  supps,
  targets,
  totals,
  waterGoal,
  workoutDone,
} from '../lib/logic';
import {useStore} from '../lib/store';
import {askCoach, go, startLive} from '../lib/ui';
import {WaterGlass} from '../components/visuals';
import {CQ} from '../lib/coach';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {buzz} from '../lib/fx';

function HeroShell({children}: {children: React.ReactNode}) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="dark">
      <Card elevation="med">
        <VStack gap={4}>
          {children}
          <Level />
        </VStack>
      </Card>
    </Theme>
  );
}

function Eyebrow({children}: {children: string}) {
  return (
    <Text type="label" color="accent" weight="semibold">
      {children.toUpperCase()}
    </Text>
  );
}

function Level() {
  const {S} = useStore();
  const all = stats(S);
  const lv = lvlOf(all.xp);
  const need = lvlStart(lv + 1) - lvlStart(lv);
  return (
    <VStack gap={1}>
      <Divider />
      <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
        <Text weight="semibold">
          Level {lv} · {levelTitle(lv)}
        </Text>
        <Text type="supporting" color="secondary" hasTabularNumbers>
          {all.txp} XP today · {(lvlStart(lv + 1) - all.xp).toLocaleString()} to level {lv + 1}
        </Text>
      </HStack>
      <ProgressBar label="Progress to next level" isLabelHidden value={all.xp - lvlStart(lv)} max={need} />
    </VStack>
  );
}

function Hero() {
  const {S, cur} = useStore();
  const ses = sessionFor(S.P, cur);
  const isT = cur === today();
  const d = getDay(S, cur);
  const when = isT ? 'Today' : fmtD(cur);
  if (!ses)
    return (
      <HeroShell>
        <VStack gap={2} align="start">
          <Eyebrow>No plan yet</Eyebrow>
          <Heading level={1} type="display-2">
            Build a stronger you.
          </Heading>
          <Text color="secondary">Set your training days and split, and your daily workout shows here.</Text>
        </VStack>
        <HStack>
          <Button label="Create my plan" variant="primary" size="lg" onClick={() => go('workout', 'plan')} />
        </HStack>
      </HeroShell>
    );
  if (ses === 'rest') {
    let next = '';
    for (let i = 1; i < 8; i++) {
      const k = addDays(cur, i);
      const x = sessionFor(S.P, k);
      if (x && x !== 'rest') {
        next = ` Next: ${x.n} on ${WDN[parse(k).getDay()]}.`;
        break;
      }
    }
    return (
      <HeroShell>
        <VStack gap={2} align="start">
          <Eyebrow>{`${when} · rest day`}</Eyebrow>
          <Heading level={1} type="display-2">
            Rest and grow.
          </Heading>
          <Text color="secondary">Walk, stretch, sleep 8 hours and hit your protein.{next}</Text>
        </VStack>
        <HStack>
          <Button label="Check recovery" size="lg" onClick={() => go('workout', 'muscles')} />
        </HStack>
      </HeroShell>
    );
  }
  const tot = sessionSets(S.P, ses);
  const dn = sessionDone(S.P, ses, d);
  return (
    <HeroShell>
      <VStack gap={2} align="start">
        <Eyebrow>{`${when}'s workout`}</Eyebrow>
        <Heading level={1} type="display-2">
          {ses.n}
          {/day$/i.test(ses.n) ? '' : ' day'}
        </Heading>
        <Text color="secondary">
          {musLabel(ses.ex)} · {ses.ex.length} exercises
        </Text>
      </VStack>
      <VStack gap={1}>
        <HStack gap={2} vAlign="end">
          <Text size="4xl" weight="bold" hasTabularNumbers>
            {dn}
            <Text size="xl" color="secondary" weight="medium">
              {' '}
              / {tot}
            </Text>
          </Text>
          <Text color="secondary">sets done</Text>
        </HStack>
        <ProgressBar label="Sets done" isLabelHidden value={dn} max={Math.max(1, tot)} />
      </VStack>
      <HStack gap={2} wrap="wrap">
        <Button
          label={dn ? 'Continue workout' : 'Start workout'}
          variant="primary"
          size="lg"
          onClick={() => startLive({ex: ses.ex, name: ses.n})}
        />
        <Button label="See the plan" variant="ghost" size="lg" onClick={() => go('workout', 'session')} />
      </HStack>
    </HeroShell>
  );
}

const pct = (v: number) => `${Math.min(999, r0(v * 100))}%`;

export default function Home() {
  const {S, cur, update, dayOf} = useStore();
  const t = targets(S.P);
  const d = getDay(S, cur);
  const s = totals(d);
  const ses = sessionFor(S.P, cur);
  const lk = t.kcal - s.k;
  const lp = t.p - s.p;
  const sc = score(S, cur);
  const low = sc.parts.slice().sort((a, b) => a[1] - b[1])[0];
  const st = streak(S);
  const L = d.water * 0.25;
  const g = waterGoal(S.P);
  const ai = useAI();
  const isPhone = useMediaQuery('(max-width: 767px)');

  const items: {id: string; n: string; on: boolean; sub: string; auto: boolean}[] = [
    ...supps(S.P).map(x => ({id: x, n: x, on: !!d.chk[x], sub: 'Tick when taken', auto: false})),
    {
      id: 'workout',
      n: 'Complete workout',
      on: ses === 'rest' || workoutDone(S, cur),
      sub: ses === 'rest' ? 'Rest day counts' : 'Ticks itself when your sets are in',
      auto: ses === 'rest',
    },
    {id: 'protein', n: 'Meet protein target', on: s.p >= t.p, sub: `${r0(s.p)} of ${t.p} g`, auto: true},
  ];

  const water = (n: number) =>
    update(D => {
      const x = dayOf(D, cur);
      x.water = Math.max(0, x.water + n);
    });

  const kcalTitle = `Calories ${lk < 0 ? 'over' : 'left'}`;
  const kcalBig = Math.abs(r0(lk)).toLocaleString();
  const kcalSub = `${r0(s.k).toLocaleString()} of ${t.kcal.toLocaleString()} kcal · ${pct(s.k / t.kcal)}`;
  const pTitle = `Protein ${lp < 0 ? 'over' : 'left'}`;
  const pBig = `${Math.abs(r0(lp))} g`;
  const pSub = `${r0(s.p)} of ${t.p} g · ${pct(s.p / t.p)}`;
  const scWord = sc.total >= 85 ? 'Elite' : sc.total >= 65 ? 'Strong' : sc.total >= 40 ? 'Building' : 'Get going';
  const scSub = scWord + (sc.total >= 95 ? ' · perfect day' : ' · next: ' + low[0].toLowerCase());
  const stBig = `${st} ${st === 1 ? 'day' : 'days'}`;
  const stSub = st >= 7 ? 'On fire. Keep it going' : `${7 - st} more for a week`;

  const setup = t.est && (
    <Card>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <StackItem size="fill">
          <Text>
            <Text weight="semibold">Set your goals</Text> for calorie and protein targets made for your body. Using
            defaults for now.
          </Text>
        </StackItem>
        <Button label="Set goals" size="sm" onClick={() => go('goals')} />
      </HStack>
    </Card>
  );

  const waterButtons = (
    <HStack gap={1} wrap="wrap">
      <Button label="−250 ml" variant="ghost" isDisabled={!d.water} onClick={() => water(-1)} />
      <Button
        label="+250 ml"
        variant="primary"
        onClick={() => {
          buzz(15);
          water(1);
        }}
      />
      <Button label="+500 ml" onClick={() => water(2)} />
    </HStack>
  );
  const waterGoalText = `Goal: ${g} litres · ${L >= g ? 'done' : (g - L).toFixed(2) + ' L to go'}`;

  const waterCard = (
    <Card>
      <VStack gap={3}>
        <Heading level={2}>Water</Heading>
        <HStack gap={4} vAlign="center">
          <WaterGlass fill={L / g} scale={1.3} />
          <VStack gap={2}>
            <Text size="4xl" weight="bold" hasTabularNumbers>
              {L.toFixed(2)} L
            </Text>
            <Text type="supporting" color="secondary">
              {waterGoalText}
            </Text>
            {waterButtons}
          </VStack>
        </HStack>
      </VStack>
    </Card>
  );

  const checklist = (
    <Card>
      <VStack gap={2}>
        <HStack hAlign="between" vAlign="center">
          <Heading level={2}>Daily checklist</Heading>
          <Text type="supporting" color="secondary">
            {items.filter(x => x.on).length} of {items.length} done
          </Text>
        </HStack>
        {items.map(x => (
          <CheckboxInput
            key={x.id}
            label={x.n}
            description={x.sub}
            value={x.on}
            isReadOnly={x.auto || x.id === 'protein'}
            onChange={on =>
              update(D => {
                buzz(15);
                dayOf(D, cur).chk[x.id] = on;
              })
            }
          />
        ))}
      </VStack>
    </Card>
  );

  const coach = isAIOn(ai) && (
    <VStack gap={2}>
      <Heading level={2}>Ask your coach</Heading>
      <HStack gap={1} wrap="wrap">
        {CQ.slice(0, 3).map(q => (
          <Token key={q} label={q} onClick={() => askCoach(q)} />
        ))}
      </HStack>
    </VStack>
  );

  // A stat row: big number on the right, bar and detail underneath.
  const statRow = (label: string, big: string, sub: string, value: number, max: number, variant?: 'success' | 'warning' | 'error') => (
    <ListItem
      key={label}
      label={label}
      description={
        <VStack gap={1}>
          <ProgressBar label={label} isLabelHidden value={Math.min(value, max)} max={max} variant={variant} />
          <Text type="supporting" color="secondary">
            {sub}
          </Text>
        </VStack>
      }
      endContent={
        <Text size="2xl" weight="bold" hasTabularNumbers>
          {big}
        </Text>
      }
    />
  );
  const scoreVariant = sc.total >= 80 ? 'success' : sc.total >= 50 ? 'warning' : 'error';
  const statList = (
    <List hasDividers edge="flush">
      {statRow(kcalTitle, kcalBig, kcalSub, s.k, t.kcal, lk < 0 ? 'warning' : undefined)}
      {statRow(pTitle, pBig, pSub, s.p, t.p)}
      {statRow('Fitness score', String(sc.total), scSub, sc.total, 100, scoreVariant)}
      {statRow('Streak', stBig, stSub, Math.min(st, 7), 7)}
    </List>
  );

  const today = (
    <Card>
      <VStack gap={2}>
        <Heading level={2}>Today</Heading>
        {statList}
      </VStack>
    </Card>
  );

  // Phones: one column, numbers straight after the workout card.
  if (isPhone)
    return (
      <VStack gap={3}>
        {setup}
        <Hero />
        {today}
        {waterCard}
        {checklist}
        {coach}
      </VStack>
    );

  // Wider screens: workout and checklist left, numbers and water right.
  return (
    <VStack gap={4}>
      {setup}
      <Grid columns={{minWidth: 340, max: 2}} gap={4} align="start">
        <VStack gap={4}>
          <Hero />
          {checklist}
        </VStack>
        <VStack gap={4}>
          {today}
          {waterCard}
        </VStack>
      </Grid>
      {coach}
    </VStack>
  );
}
