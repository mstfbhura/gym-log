import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Divider} from '@astryxdesign/core/Divider';
import {Theme} from '@astryxdesign/core/theme';
import * as stylex from '@stylexjs/stylex';
import {themes, defaultThemeSlug} from '../astryx-themes';
import {isAIOn, useAI} from '../lib/ai';
import {Token} from '@astryxdesign/core/Token';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, VStack, StackItem} from '@astryxdesign/core/Stack';
import {Flame} from 'lucide-react';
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
import {Ring, WaterGlass} from '../components/visuals';
import {CQ} from '../lib/coach';
import {buzz} from '../lib/fx';

const hs = stylex.create({
  // A lime glow over the dark card, so the day's plan is the first thing you see.
  hero: {
    borderRadius: 'var(--radius-container)',
    backgroundImage:
      'radial-gradient(120% 140% at 100% 0%, var(--color-accent-muted) 0%, transparent 55%), linear-gradient(160deg, var(--color-background-surface), var(--color-background-body))',
  },
});

function HeroShell({children}: {children: React.ReactNode}) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="dark">
      <Card padding={0} elevation="med">
        <VStack gap={4} padding={5} xstyle={hs.hero}>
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

function Tile({ring, title, big, sub}: {ring: React.ReactNode; title: string; big: string; sub: string}) {
  return (
    <Card>
      <VStack gap={2}>
        <HStack hAlign="between" vAlign="center" gap={2}>
          <Text type="supporting" color="secondary" weight="medium">
            {title}
          </Text>
          {ring}
        </HStack>
        <Text size="3xl" weight="bold" hasTabularNumbers>
          {big}
        </Text>
        <Text type="supporting" color="secondary">
          {sub}
        </Text>
      </VStack>
    </Card>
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

  return (
    <VStack gap={4}>
      <Hero />

      {t.est && (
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
      )}

      <Grid columns={{minWidth: 150, max: 4}} gap={3}>
        <Tile
          ring={
            <Ring
              value={s.k / t.kcal}
              color={lk < 0 ? 'var(--color-error)' : undefined}
              size={44}
              stroke={16}
              label={`Calories ${pct(s.k / t.kcal)} of target`}
            />
          }
          title={`Calories ${lk < 0 ? 'over' : 'left'}`}
          big={Math.abs(r0(lk)).toLocaleString()}
          sub={`${r0(s.k).toLocaleString()} of ${t.kcal.toLocaleString()} kcal · ${pct(s.k / t.kcal)}`}
        />
        <Tile
          ring={
            <Ring value={s.p / t.p} size={44} stroke={16} label={`Protein ${pct(s.p / t.p)} of target`} />
          }
          title={`Protein ${lp < 0 ? 'over' : 'left'}`}
          big={`${Math.abs(r0(lp))} g`}
          sub={`${r0(s.p)} of ${t.p} g · ${pct(s.p / t.p)}`}
        />
        <Tile
          ring={
            <Ring
              value={sc.total / 100}
              color={sc.total >= 80 ? undefined : sc.total >= 50 ? 'var(--color-warning)' : 'var(--color-error)'}
              size={44}
              stroke={16}
              label={`Fitness score ${sc.total} of 100`}
            />
          }
          title="Fitness score"
          big={String(sc.total)}
          sub={
            (sc.total >= 85 ? 'Elite' : sc.total >= 65 ? 'Strong' : sc.total >= 40 ? 'Building' : 'Get going') +
            (sc.total >= 95 ? ' · perfect day' : ' · next: ' + low[0].toLowerCase())
          }
        />
        <Tile
          ring={
            <Ring value={Math.min(1, st / 7)} size={44} stroke={16} label={`Streak ${st} days`}>
              <Icon icon={Flame} size="sm" color="accent" />
            </Ring>
          }
          title="Streak"
          big={`${st} ${st === 1 ? 'day' : 'days'}`}
          sub={st >= 7 ? 'On fire. Keep it going' : `${7 - st} more for a week`}
        />
      </Grid>

      <Grid columns={{minWidth: 320}} gap={3}>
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
                  Goal: {g} litres · {L >= g ? 'done' : (g - L).toFixed(2) + ' L to go'}
                </Text>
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
              </VStack>
            </HStack>
          </VStack>
        </Card>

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
      </Grid>

      {isAIOn(ai) && (
      <VStack gap={2}>
        <Heading level={2}>Ask your coach</Heading>
        <HStack gap={1} wrap="wrap">
          {CQ.slice(0, 3).map(q => (
            <Token key={q} label={q} onClick={() => askCoach(q)} />
          ))}
        </HStack>
      </VStack>
      )}
    </VStack>
  );
}
