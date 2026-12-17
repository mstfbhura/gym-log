import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Badge} from '@astryxdesign/core/Badge';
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

function Hero() {
  const {S, cur} = useStore();
  const ses = sessionFor(S.P, cur);
  const isT = cur === today();
  const d = getDay(S, cur);
  if (!ses)
    return (
      <Card padding={5}>
        <VStack gap={2} align="start">
          <Token label="No plan yet" size="sm" />
          <Heading level={1}>Build a stronger you.</Heading>
          <Text color="secondary">Set your training days and split, and your daily workout shows here.</Text>
          <Button label="Create my plan" variant="primary" onClick={() => go('workout', 'plan')} />
        </VStack>
      </Card>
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
      <Card padding={5}>
        <VStack gap={2} align="start">
          <Token label={`${isT ? 'Today' : fmtD(cur)} · rest day`} size="sm" />
          <Heading level={1}>Rest and grow.</Heading>
          <Text color="secondary">Walk, stretch, sleep 8 hours and hit your protein.{next}</Text>
          <Button label="Check recovery" onClick={() => go('workout', 'muscles')} />
        </VStack>
      </Card>
    );
  }
  const tot = sessionSets(S.P, ses);
  const dn = sessionDone(S.P, ses, d);
  return (
    <Card padding={5}>
      <VStack gap={2} align="start">
        <Token label={`${isT ? "Today's workout" : fmtD(cur)} · ${dn}/${tot} sets`} size="sm" color="green" />
        <Heading level={1}>
          {ses.n}
          {/day$/i.test(ses.n) ? '' : ' day'}
        </Heading>
        <Text color="secondary">
          {musLabel(ses.ex)} · {ses.ex.length} exercises
        </Text>
        <HStack gap={2} wrap="wrap">
          <Button
            label={dn ? 'Continue workout' : 'Start workout'}
            variant="primary"
            onClick={() => startLive({ex: ses.ex, name: ses.n})}
          />
          <Button label="See the plan" variant="ghost" onClick={() => go('workout', 'session')} />
        </HStack>
      </VStack>
    </Card>
  );
}

function Tile({ring, title, big, sub}: {ring: React.ReactNode; title: string; big: string; sub: string}) {
  return (
    <Card>
      <HStack gap={3} vAlign="center">
        {ring}
        <VStack gap={0.5}>
          <Text type="supporting" color="secondary">
            {title}
          </Text>
          <Text size="2xl" weight="bold" hasTabularNumbers>
            {big}
          </Text>
          <Text type="supporting" color="secondary">
            {sub}
          </Text>
        </VStack>
      </HStack>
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
  const all = stats(S);
  const lv = lvlOf(all.xp);
  const need = lvlStart(lv + 1) - lvlStart(lv);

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

      <Card>
        <HStack gap={3} vAlign="center">
          <Badge label={String(lv)} variant="green" />
          <StackItem size="fill">
            <VStack gap={1}>
              <Text weight="semibold">
                Level {lv} · {levelTitle(lv)}
              </Text>
              <ProgressBar label="Progress to next level" isLabelHidden value={all.xp - lvlStart(lv)} max={need} />
              <Text type="supporting" color="secondary">
                {all.txp} XP today · {(lvlStart(lv + 1) - all.xp).toLocaleString()} XP to level {lv + 1}
              </Text>
            </VStack>
          </StackItem>
        </HStack>
      </Card>

      <Grid columns={{minWidth: 260}} gap={3}>
        <Tile
          ring={
            <Ring
              value={s.k / t.kcal}
              color={lk < 0 ? 'var(--color-error)' : undefined}
              label={`Calories ${pct(s.k / t.kcal)} of target`}>
              <Text size="sm" weight="semibold">
                {pct(s.k / t.kcal)}
              </Text>
            </Ring>
          }
          title={`Calories ${lk < 0 ? 'over' : 'left'}`}
          big={Math.abs(r0(lk)).toLocaleString()}
          sub={`${r0(s.k).toLocaleString()} of ${t.kcal.toLocaleString()}`}
        />
        <Tile
          ring={
            <Ring value={s.p / t.p} label={`Protein ${pct(s.p / t.p)} of target`}>
              <Text size="sm" weight="semibold">
                {pct(s.p / t.p)}
              </Text>
            </Ring>
          }
          title={`Protein ${lp < 0 ? 'over' : 'left'}`}
          big={`${Math.abs(r0(lp))} g`}
          sub={`${r0(s.p)} of ${t.p} g`}
        />
        <Tile
          ring={
            <Ring
              value={sc.total / 100}
              color={sc.total >= 80 ? undefined : sc.total >= 50 ? 'var(--color-warning)' : 'var(--color-error)'}
              label={`Fitness score ${sc.total} of 100`}>
              <Text size="lg" weight="bold">
                {sc.total}
              </Text>
            </Ring>
          }
          title="Fitness score"
          big={sc.total >= 85 ? 'Elite' : sc.total >= 65 ? 'Strong' : sc.total >= 40 ? 'Building' : 'Get going'}
          sub={sc.total >= 95 ? 'Perfect day' : 'Biggest gain: ' + low[0].toLowerCase()}
        />
        <Tile
          ring={
            <Ring value={Math.min(1, st / 7)} label={`Streak ${st} days`}>
              <Icon icon={Flame} color="accent" />
            </Ring>
          }
          title="Consistency streak"
          big={`${st} ${st === 1 ? 'day' : 'days'}`}
          sub={st >= 7 ? 'On fire. Keep it going' : `${7 - st} more for a week`}
        />
      </Grid>

      <Grid columns={{minWidth: 320}} gap={3}>
        <Card>
          <VStack gap={3}>
            <Heading level={2}>Water</Heading>
            <HStack gap={4} vAlign="center">
              <WaterGlass fill={L / g} />
              <VStack gap={2}>
                <Text size="2xl" weight="bold" hasTabularNumbers>
                  {L.toFixed(2)} L
                </Text>
                <Text type="supporting" color="secondary">
                  Goal: {g} litres · {L >= g ? 'done' : (g - L).toFixed(2) + ' L to go'}
                </Text>
                <HStack gap={1} wrap="wrap">
                  <Button label="−250 ml" size="sm" variant="ghost" isDisabled={!d.water} onClick={() => water(-1)} />
                  <Button
                    label="+250 ml"
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      buzz(15);
                      water(1);
                    }}
                  />
                  <Button label="+500 ml" size="sm" onClick={() => water(2)} />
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

      <VStack gap={2}>
        <Heading level={2}>Ask your coach</Heading>
        <HStack gap={1} wrap="wrap">
          {CQ.slice(0, 3).map(q => (
            <Token key={q} label={q} onClick={() => askCoach(q)} />
          ))}
        </HStack>
      </VStack>
    </VStack>
  );
}
