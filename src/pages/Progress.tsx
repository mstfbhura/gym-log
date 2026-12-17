import {useMemo, useState} from 'react';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Icon} from '@astryxdesign/core/Icon';
import {Selector} from '@astryxdesign/core/Selector';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {FileInput} from '@astryxdesign/core/FileInput';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Table} from '@astryxdesign/core/Table';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Trash2} from 'lucide-react';
import {WDN} from '../lib/data';
import {ICONS} from '../lib/shapes';
import {addDays, fmtD, parse, r0, today, uid} from '../lib/dates';
import {isAIOn, useAI} from '../lib/ai';
import {BADGES, e1, getDay, stats, targets, totals} from '../lib/logic';
import {useStore} from '../lib/store';
import {shrink, toDataURL} from '../lib/fx';
import {LineChart, TargetBar, type Point} from '../components/visuals';

const BM = {weight: ['Weight', 'kg'], chest: ['Chest', 'cm'], arm: ['Arm', 'cm'], waist: ['Waist', 'cm']} as const;
type Metric = keyof typeof BM;

const okImg = (s: unknown) => typeof s === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);

function Stat({title, big, sub, tone}: {title: string; big: string; sub: string; tone?: 'good' | 'bad'}) {
  return (
    <Card>
      <VStack gap={0.5}>
        <Text type="supporting" color="secondary">
          {title}
        </Text>
        <Text size="3xl" weight="bold" hasTabularNumbers>
          {big}
        </Text>
        <HStack gap={1} vAlign="center">
          {tone && <Icon icon={tone === 'good' ? 'arrowUp' : 'arrowDown'} size="sm" color={tone === 'good' ? 'success' : 'warning'} />}
          <Text type="supporting" color="secondary">
            {sub}
          </Text>
        </HStack>
      </VStack>
    </Card>
  );
}

function BadgeIcon({path, isOn}: {path: string; isOn: boolean}) {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={path}
        fill="none"
        stroke={isOn ? 'var(--color-icon-accent)' : 'var(--color-icon-disabled)'}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Progress() {
  const {S, cur, update, updateWithUndo, dayOf, toast} = useStore();
  const t = targets(S.P);
  const td = today();

  /* headline stats */
  const ws = Object.keys(S.D)
    .sort()
    .filter(k => S.D[k].weight)
    .map(k => [k, +S.D[k].weight!] as const);
  const lastW = ws[ws.length - 1];
  const past = ws.filter(([k]) => k <= addDays(td, -28));
  const ref = past.length ? past[past.length - 1] : ws[0];
  const dW = lastW && ref && ref !== lastW ? lastW[1] - ref[1] : null;
  const wk = [...Array(7)].map((_, i) => getDay(S, addDays(td, -i)));
  const logged = wk.filter(d => d.meals.length);
  const avg = logged.length ? logged.reduce((a, d) => a + totals(d).k, 0) / logged.length : 0;
  const avgP = logged.length ? logged.reduce((a, d) => a + totals(d).p, 0) / logged.length : 0;
  const trained = wk.filter(d => d.sets.length).length;
  const vol = wk.reduce((a, d) => a + d.sets.reduce((b, s) => b + s.w * s.r, 0), 0);
  const good = dW != null && (S.P && +(S.P.goal ?? 0) < 0 ? dW < 0 : dW > 0);
  const all = stats(S);
  const ai = useAI();
  // Keep the coach badge only if it is earned or the coach is available.
  const badges = BADGES.filter(b => b.id !== 'ask' || isAIOn(ai) || b.test(all, S));
  const on = badges.filter(b => b.test(all, S));

  /* strength */
  const exs = useMemo(() => {
    const c: Record<string, number> = {};
    for (const k in S.D) for (const s of S.D[k].sets) c[s.ex] = (c[s.ex] || 0) + 1;
    return Object.keys(c).sort((a, b) => c[b] - c[a]);
  }, [S]);
  const [exSel, setEx] = useState<string | null>(null);
  const ex = exSel && exs.includes(exSel) ? exSel : exs[0] || null;
  const spts = ex
    ? Object.keys(S.D)
        .sort()
        .flatMap(k => {
          const s = S.D[k].sets.filter(x => x.ex === ex);
          return s.length
            ? [{t: parse(k).getTime(), v: Math.max(...s.map(x => x.w)), k, e: Math.max(...s.map(x => e1(x.w, x.r)))}]
            : [];
        })
    : [];
  const sHead = (() => {
    if (!spts.length) return null;
    const f = spts[0];
    const l = spts[spts.length - 1];
    const dw = l.v - f.v;
    const weeks = Math.max(1, Math.round((l.t - f.t) / (7 * 864e5)));
    return {
      big: `${dw >= 0 ? '+' : ''}${+dw.toFixed(1)} kg`,
      sub: `Top set over ${spts.length > 1 ? weeks + ' ' + (weeks === 1 ? 'week' : 'weeks') : '1 session'} · est. 1RM now ${l.e.toFixed(1)} kg`,
      up: dw >= 0,
    };
  })();

  /* body */
  const day = getDay(S, cur);
  const [metric, setMetric] = useState<Metric>('weight');
  const [body, setBody] = useState<Record<Metric, number | null>>({weight: null, chest: null, arm: null, waist: null});
  const [bodyKey, setBodyKey] = useState('');
  if (bodyKey !== cur + ':' + JSON.stringify([day.weight, day.meas])) {
    setBodyKey(cur + ':' + JSON.stringify([day.weight, day.meas]));
    setBody({weight: day.weight, chest: day.meas.chest ?? null, arm: day.meas.arm ?? null, waist: day.meas.waist ?? null});
  }
  const bpts: Point[] = Object.keys(S.D)
    .sort()
    .flatMap(k => {
      const d = S.D[k];
      const v = metric === 'weight' ? d.weight : d.meas[metric];
      return v ? [{t: parse(k).getTime(), v: +v, label: fmtD(k)}] : [];
    })
    .slice(-120);
  const saveBody = () => {
    const v = (x: number | null) => (x && x > 0 ? +x.toFixed(1) : null);
    update(D => {
      const d = dayOf(D, cur);
      d.weight = v(body.weight);
      d.meas = {chest: v(body.chest), arm: v(body.arm), waist: v(body.waist)};
      if (cur === today() && D.P && d.weight) D.P.wt = d.weight;
    });
    toast('Body stats saved');
  };

  /* photos */
  const photos = S.PH.filter(p => okImg(p.img)).sort((a, b) => (a.date < b.date ? -1 : 1));
  const addPhoto = async (f: File | File[] | null) => {
    const file = Array.isArray(f) ? f[0] : f;
    if (!file) return;
    const url = await toDataURL(await shrink(file, 420, 0.72)).catch(() => '');
    if (!okImg(url)) {
      toast('Could not read that photo');
      return;
    }
    update(D => {
      D.PH.push({kind: 'photo', id: uid(), date: cur, img: url});
    });
    toast('Photo saved');
  };

  /* calories, 14 days */
  const days = [...Array(14)].map((_, i) => addDays(td, i - 13));
  const vals = days.map(k => totals(getDay(S, k)).k);
  const mx = Math.max(t.kcal * 1.3, ...vals) || 1;

  /* records */
  const pr: Record<string, {e: number; w: number; r: number; k: string}> = {};
  for (const k in S.D)
    for (const s of S.D[k].sets) {
      const e = e1(s.w, s.r);
      if (!pr[s.ex] || e > pr[s.ex].e) pr[s.ex] = {e, w: s.w, r: s.r, k};
    }
  const rows = Object.entries(pr)
    .sort((a, b) => b[1].e - a[1].e)
    .map(([n, v]) => ({id: n, n, set: `${v.w} × ${v.r}`, date: fmtD(v.k), e: v.e.toFixed(1) + ' kg'}));

  return (
    <VStack gap={4}>
      <Heading level={1} type="display-3">Progress</Heading>

      <Grid columns={{minWidth: 200}} gap={3}>
        <Stat
          title="Body weight"
          big={lastW ? lastW[1].toFixed(1) + ' kg' : '–'}
          sub={dW == null ? 'Log weight below' : `${dW > 0 ? '+' : ''}${dW.toFixed(1)} kg since ${fmtD(ref[0])}`}
          tone={dW == null ? undefined : good ? 'good' : 'bad'}
        />
        <Stat title="Avg protein, 7 days" big={logged.length ? r0(avgP) + ' g' : '–'} sub={logged.length ? `Target ${t.p} g` : 'No food logged'} />
        <Stat
          title="Avg calories, 7 days"
          big={logged.length ? r0(avg).toLocaleString() : '–'}
          sub={logged.length ? `Target ${t.kcal.toLocaleString()}` : 'No food logged'}
        />
        <Stat title="Training, 7 days" big={trained + (trained === 1 ? ' day' : ' days')} sub={`${(vol / 1000).toFixed(1)}k kg lifted`} />
      </Grid>

      <Card>
        <VStack gap={3}>
          <HStack hAlign="between" vAlign="center">
            <Heading level={2}>Achievements</Heading>
            <Text color="secondary">
              {on.length} of {badges.length}
            </Text>
          </HStack>
          <Grid columns={{minWidth: 150}} gap={2}>
            {badges.map(b => {
              const isOn = on.includes(b);
              return (
                <Card key={b.id} variant={isOn ? 'default' : 'transparent'} elevation={isOn ? 'low' : 'none'} padding={3}>
                  <VStack gap={1}>
                    <BadgeIcon path={ICONS[b.icon]} isOn={isOn} />
                    <Text weight="semibold" color={isOn ? 'primary' : 'disabled'}>
                      {b.name}
                    </Text>
                    <Text type="supporting" color="secondary">
                      {isOn ? 'Unlocked · ' : ''}
                      {b.desc}
                    </Text>
                  </VStack>
                </Card>
              );
            })}
          </Grid>
        </VStack>
      </Card>

      <Grid columns={{minWidth: 340}} gap={4} align="start">
        <Card>
          <VStack gap={3}>
            <Heading level={2}>Strength</Heading>
            <Selector
              label="Exercise"
              options={exs.length ? exs.map(x => ({value: x, label: x})) : [{value: '', label: 'No lifts logged yet'}]}
              value={ex ?? ''}
              onChange={v => setEx(v)}
              hasSearch={exs.length > 8}
              isDisabled={!exs.length}
            />
            {sHead && (
              <VStack gap={0.5}>
                <Text size="3xl" weight="bold" color={sHead.up ? 'accent' : 'primary'} hasTabularNumbers>
                  {sHead.big}
                </Text>
                <Text type="supporting" color="secondary">
                  {sHead.sub}
                </Text>
              </VStack>
            )}
            <LineChart
              points={spts.map(p => ({t: p.t, v: p.v, label: fmtD(p.k)}))}
              unit="kg"
              label={ex ? `Top set weight for ${ex} over time` : 'Strength chart'}
              empty={ex ? 'Log this lift on 2 or more days to see a trend' : 'Log sets to see your strength grow'}
            />
          </VStack>
        </Card>

        <Card>
          <VStack gap={3}>
            <Heading level={2}>Body</Heading>
            <Grid columns={2} gap={2}>
              {(Object.keys(BM) as Metric[]).map(m => (
                <NumberInput
                  key={m}
                  label={BM[m][0]}
                  units={BM[m][1]}
                  value={body[m]}
                  onChange={v => setBody(b => ({...b, [m]: v}))}
                  min={0}
                  step={0.1}
                />
              ))}
            </Grid>
            <Button label={`Save for ${cur === td ? 'today' : fmtD(cur)}`} variant="primary" onClick={saveBody} />
            <SegmentedControl label="Chart shows" value={metric} onChange={v => setMetric(v as Metric)} size="sm">
              {(Object.keys(BM) as Metric[]).map(m => (
                <SegmentedControlItem key={m} value={m} label={BM[m][0]} />
              ))}
            </SegmentedControl>
            <LineChart
              points={bpts}
              unit={BM[metric][1]}
              goal={metric === 'weight' && S.P && +(S.P.gw ?? 0) ? +S.P.gw! : undefined}
              label={`${BM[metric][0]} over time`}
              empty={`Log your ${BM[metric][0].toLowerCase()} on 2 or more days to see a trend`}
            />
          </VStack>
        </Card>
      </Grid>

      <Grid columns={{minWidth: 340}} gap={4} align="start">
        <Card>
          <VStack gap={3}>
            <Heading level={2}>Calories, last 14 days</Heading>
            <Text type="supporting" color="secondary">
              The tick marks your target of {t.kcal.toLocaleString()} kcal.
            </Text>
            {days.map((k, i) => (
              <Grid key={k} columns={3} gap={2} align="center">
                <Text type="supporting" color="secondary" hasTabularNumbers>
                  {WDN[parse(k).getDay()]} {parse(k).getDate()}
                </Text>
                <TargetBar
                  value={vals[i]}
                  max={mx}
                  target={t.kcal}
                  isOver={vals[i] > t.kcal * 1.05}
                  label={`${fmtD(k)}: ${r0(vals[i])} kcal of ${t.kcal}`}
                />
                <Text hasTabularNumbers justify="end">
                  {vals[i] ? r0(vals[i]).toLocaleString() : '–'}
                </Text>
              </Grid>
            ))}
          </VStack>
        </Card>

        <Card>
          <VStack gap={3}>
            <Heading level={2}>Personal records</Heading>
            <Table
              data={rows}
              idKey="id"
              density="compact"
              columns={[
                {key: 'n', header: 'Exercise'},
                {key: 'set', header: 'Best set', renderCell: r => `${r.set} · ${r.date}`},
                {key: 'e', header: 'Est. 1RM', align: 'end'},
              ]}
              emptyState={<EmptyState isCompact title="No records yet" description="Log sets to see your records here." />}
            />
          </VStack>
        </Card>
      </Grid>

      <Card>
        <VStack gap={3}>
          <Heading level={2}>Progress photos</Heading>
          <Text type="supporting" color="secondary">
            Saved small, on this device only, for {cur === td ? 'today' : fmtD(cur)}.
          </Text>
          <FileInput label="Add a photo" isLabelHidden accept="image/*" value={null} onChange={addPhoto} placeholder="Add a progress photo" />
          {photos.length ? (
            <Grid columns={{minWidth: 120}} gap={2}>
              {photos.map(p => (
                <VStack key={p.id} gap={1}>
                  <img src={p.img} alt={`Progress photo, ${fmtD(p.date)}`} style={{width: '100%', borderRadius: 'var(--radius-md)'}} />
                  <HStack hAlign="between" vAlign="center">
                    <Text type="supporting" color="secondary">
                      {fmtD(p.date)}
                    </Text>
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label={`Delete photo from ${fmtD(p.date)}`}
                      icon={<Icon icon={Trash2} />}
                      onClick={() =>
                        updateWithUndo(D => {
                          D.PH = D.PH.filter(x => x.id !== p.id);
                        }, 'Photo deleted')
                      }
                    />
                  </HStack>
                </VStack>
              ))}
            </Grid>
          ) : (
            <Text color="secondary">No photos yet.</Text>
          )}
          {photos.length > 1 && (
            <VStack gap={2}>
              <Heading level={3}>Then and now</Heading>
              <Grid columns={2} gap={2}>
                {[photos[0], photos[photos.length - 1]].map((p, i) => (
                  <VStack key={p.id} gap={1}>
                    <img src={p.img} alt={i ? 'Latest photo' : 'First photo'} style={{width: '100%', borderRadius: 'var(--radius-md)'}} />
                    <Text type="supporting" color="secondary" justify="center">
                      {fmtD(p.date)}
                    </Text>
                  </VStack>
                ))}
              </Grid>
            </VStack>
          )}
        </VStack>
      </Card>
    </VStack>
  );
}
