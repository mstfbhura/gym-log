import {useState} from 'react';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Icon} from '@astryxdesign/core/Icon';
import {Selector} from '@astryxdesign/core/Selector';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {TextInput} from '@astryxdesign/core/TextInput';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Divider} from '@astryxdesign/core/Divider';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Download} from 'lucide-react';
import {supps, targets, waterGoal} from '../lib/logic';
import {exportData, readBackup, useStore} from '../lib/store';
import {getCode, isAIOn, setCode, useAI} from '../lib/ai';
import type {Profile} from '../lib/types';

const ACT = [
  {value: '1.2', label: 'Desk job, little exercise'},
  {value: '1.375', label: 'Train 1 to 3 days a week'},
  {value: '1.55', label: 'Train 3 to 5 days a week'},
  {value: '1.725', label: 'Train 6 to 7 days a week'},
  {value: '1.9', label: 'Hard training plus physical job'},
];
const GOAL = [
  {value: '-750', label: 'Lose fat fast (about 0.7 kg a week)'},
  {value: '-500', label: 'Lose fat (about 0.5 kg a week)'},
  {value: '0', label: 'Maintain and recomp'},
  {value: '250', label: 'Lean bulk (about 0.25 kg a week)'},
  {value: '500', label: 'Bulk (about 0.5 kg a week)'},
];
const OVR = [
  ['kcal', 'Calories', 'kcal'],
  ['p', 'Protein', 'g'],
  ['c', 'Carbs', 'g'],
  ['f', 'Fat', 'g'],
] as const;

type Form = {sex: 'm' | 'f'; age: number | null; ht: number | null; wt: number | null; gw: number | null; act: string; goal: string};

const fromProfile = (p: Profile | null): Form => ({
  sex: p?.sex || 'm',
  age: p?.age ?? null,
  ht: p?.ht ?? null,
  wt: p?.wt ?? null,
  gw: p?.gw ?? null,
  act: String(p?.act ?? '1.55'),
  goal: String(p?.goal ?? '250'),
});

function AISettings() {
  const ai = useAI();
  if (!isAIOn(ai)) return null;
  return <AISettingsCard />;
}

function AISettingsCard() {
  const ai = useAI();
  const [code, setC] = useState(getCode);
  const [msg, setMsg] = useState('');
  return (
    <Card>
      <VStack gap={3}>
        <Heading level={2}>AI features</Heading>
        <Text color="secondary">
          {ai.state === 'ready'
            ? 'Connected. The coach, meal plans and food estimates are on.'
            : ai.state === 'checking'
              ? 'Checking the connection…'
              : ai.state === 'needs-code'
                ? 'The AI service needs an access code. Ask the person who runs this site for it.'
                : 'The AI service is not reachable. The rest of the app works without it.'}
        </Text>
        {(ai.state === 'needs-code' || getCode()) && (
          <HStack gap={2} vAlign="end">
            <TextInput label="Access code" type="password" value={code} onChange={setC} width="100%" autoComplete="off" />
            <Button
              label="Save"
              clickAction={async () => {
                const ok = await setCode(code);
                setMsg(ok ? 'Code accepted.' : 'That code did not work.');
              }}
            />
          </HStack>
        )}
        {msg && (
          <Text type="supporting" color="secondary">
            {msg}
          </Text>
        )}
      </VStack>
    </Card>
  );
}

export default function Goals() {
  const {S, update, replaceAll, toast} = useStore();
  const t = targets(S.P);
  const [form, setForm] = useState<Form>(() => fromProfile(S.P));
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => ({...f, [k]: v}));
  const [water, setWater] = useState<number | null>(S.P?.water ?? null);
  const [sup, setSup] = useState(() => supps(S.P).join(', '));
  const [backup, setBackup] = useState<File | null>(null);

  const save = () => {
    if (!((form.age ?? 0) > 0 && (form.ht ?? 0) > 0 && (form.wt ?? 0) > 0)) {
      toast('Fill in age, height and weight');
      return;
    }
    update(D => {
      D.P = {...(D.P || {}), kind: 'profile', ...form, act: +form.act, goal: +form.goal};
    });
    toast('Goals saved');
  };

  let exp = 'Fill in your details and save to calculate your targets.';
  if (!t.est && S.P) {
    exp = `You burn about ${t.bmr!.toLocaleString()} kcal at rest and about ${t.tdee!.toLocaleString()} kcal a day with your activity.`;
    const adj = +(S.P.goal ?? 0);
    const gw = +(S.P.gw ?? 0);
    const w = +(S.P.wt ?? 0);
    if (gw && adj && Math.sign(gw - w) === Math.sign(adj))
      exp += ` At this pace you'd reach ${gw} kg in about ${Math.ceil(Math.abs(gw - w) / ((Math.abs(adj) * 7) / 7700))} weeks.`;
  }

  return (
    <VStack gap={4}>
      <Heading level={1} type="display-3">Goals and settings</Heading>
      <Grid columns={{minWidth: 340}} gap={4} align="start">
        <VStack gap={4}>
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Your body and goal</Heading>
              <Grid columns={2} gap={2}>
                <Selector
                  label="Sex"
                  options={[
                    {value: 'm', label: 'Male'},
                    {value: 'f', label: 'Female'},
                  ]}
                  value={form.sex}
                  onChange={v => v && set('sex', v as 'm' | 'f')}
                />
                <NumberInput label="Age" value={form.age} onChange={v => set('age', v)} min={10} max={100} isIntegerOnly />
                <NumberInput label="Height" units="cm" value={form.ht} onChange={v => set('ht', v)} min={100} max={250} />
                <NumberInput label="Weight" units="kg" value={form.wt} onChange={v => set('wt', v)} min={30} max={300} step={0.1} />
                <NumberInput label="Goal weight" units="kg" value={form.gw} onChange={v => set('gw', v)} min={30} max={300} step={0.1} isOptional />
              </Grid>
              <Selector label="Activity" options={ACT} value={form.act} onChange={v => v && set('act', v)} />
              <Selector label="Goal" options={GOAL} value={form.goal} onChange={v => v && set('goal', v)} />
              <Button label="Save goals" variant="primary" onClick={save} />
              <Divider />
              <Grid columns={4} gap={2}>
                {(
                  [
                    ['kcal', t.kcal.toLocaleString()],
                    ['Protein', t.p + ' g'],
                    ['Carbs', t.c + ' g'],
                    ['Fat', t.f + ' g'],
                  ] as const
                ).map(([a, b]) => (
                  <VStack key={a} gap={0.5}>
                    <Text size="xl" weight="bold" hasTabularNumbers>
                      {b}
                    </Text>
                    <Text type="supporting" color="secondary">
                      {a}
                    </Text>
                  </VStack>
                ))}
              </Grid>
              <Text color="secondary">{exp}</Text>
            </VStack>
          </Card>

          <Card>
            <VStack gap={3}>
              <Heading level={2}>Daily targets</Heading>
              <Text type="supporting" color="secondary">
                Optional. Leave blank to use the calculated numbers.
              </Text>
              <Grid columns={{minWidth: 84, max: 4}} gap={2}>
                {OVR.map(([k, l, u]) => (
                  <NumberInput
                    key={k}
                    label={l}
                    units={u}
                    min={0}
                    hasClear
                    placeholder="Auto"
                    value={S.P?.ovr?.[k] ?? null}
                    onChange={v =>
                      update(D => {
                        D.P = D.P || {kind: 'profile'};
                        D.P.ovr = D.P.ovr || {};
                        if (v != null && v > 0) D.P.ovr[k] = v;
                        else delete D.P.ovr[k];
                      })
                    }
                  />
                ))}
              </Grid>
            </VStack>
          </Card>
        </VStack>

        <VStack gap={4}>
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Water and supplements</Heading>
              <NumberInput
                label="Water goal"
                units="L"
                description={`Leave blank for automatic: ${waterGoal(S.P ? {...S.P, water: null} : null)} L for your weight.`}
                value={water}
                onChange={setWater}
                min={0}
                step={0.25}
                hasClear
              />
              <TextInput
                label="Daily supplements"
                description="Separate with commas. Each one gets a tick box on Home."
                placeholder="Creatine, Whey isolate"
                value={sup}
                onChange={setSup}
              />
              <Button
                label="Save"
                onClick={() => {
                  update(D => {
                    D.P = D.P || {kind: 'profile'};
                    D.P.water = water && water > 0 ? water : null;
                    D.P.supps = sup
                      .split(',')
                      .map(s => s.trim().slice(0, 40))
                      .filter(Boolean)
                      .slice(0, 8);
                  });
                  toast('Saved');
                }}
              />
            </VStack>
          </Card>

          <AISettings />

          <Card>
            <VStack gap={3}>
              <Heading level={2}>Your data</Heading>
              <Text color="secondary">
                Everything is saved in this browser only. Download a backup to keep it safe or move it to another device.
              </Text>
              <HStack>
                <Button label="Download backup" icon={<Icon icon={Download} />} onClick={exportData} />
              </HStack>
              <FileInput
                label="Restore a backup"
                description="Replaces all data in this browser with the backup."
                accept="application/json,.json"
                value={backup}
                onChange={async f => {
                  const file = Array.isArray(f) ? f[0] : f;
                  setBackup(file);
                  if (!file) return;
                  try {
                    const next = await readBackup(file);
                    if (!confirm('Replace all data in this browser with this backup?')) return;
                    replaceAll(next);
                    toast('Backup restored');
                  } catch {
                    toast('That file is not a FITCORE backup');
                  }
                  setBackup(null);
                }}
              />
            </VStack>
          </Card>
        </VStack>
      </Grid>
    </VStack>
  );
}
