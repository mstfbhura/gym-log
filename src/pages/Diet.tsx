import {useState} from 'react';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Icon} from '@astryxdesign/core/Icon';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Selector} from '@astryxdesign/core/Selector';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {TextInput} from '@astryxdesign/core/TextInput';
import {FileInput} from '@astryxdesign/core/FileInput';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {List, ListItem} from '@astryxdesign/core/List';
import {Divider} from '@astryxdesign/core/Divider';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Banner} from '@astryxdesign/core/Banner';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Plus} from 'lucide-react';
import {FOODS, MEALS, MORDER, type Food} from '../lib/data';
import {fmtD, r0, today, uid} from '../lib/dates';
import {getDay, mealIdx, nextFoods, recentFoods, targets, totals} from '../lib/logic';
import {useStore} from '../lib/store';
import {askCoach, go, useRoute} from '../lib/ui';
import {aiErrorText, estimateFood, estimatePhoto, isAIOn, makeMealPlan, swapMeal, useAI, type Estimate} from '../lib/ai';
import {shrink, toDataURL} from '../lib/fx';
import type {DietPrefs, PlannedMeal} from '../lib/types';

const TABS = [
  ['today', 'Food log'],
  ['plan', 'Meal plan'],
  ['grocery', 'Grocery list'],
] as const;

const macro = (f: {p: number; c: number; f: number}) => `P ${r0(f.p)} · C ${r0(f.c)} · F ${r0(f.f)}`;

function AINote() {
  const ai = useAI();
  if (ai.state !== 'needs-code') return null;
  return (
    <Banner
      status="info"
      collapsible={false}
      title={ai.state === 'needs-code' ? 'AI needs an access code' : 'AI is not connected'}
      description={
        ai.state === 'needs-code'
          ? 'Enter the access code in Goals and settings to use photo estimates and meal plans.'
          : 'Photo estimates, text estimates and meal plans need the FITCORE AI service. Everything else works without it.'
      }
      endContent={ai.state === 'needs-code' ? <Button size="sm" label="Open settings" onClick={() => go('goals')} /> : undefined}
    />
  );
}

/* ---------- food log ---------- */

function Today() {
  const {S, cur, updateWithUndo, dayOf, toast} = useStore();
  const ai = useAI();
  const t = targets(S.P);
  const d = getDay(S, cur);
  const s = totals(d);
  const lk = t.kcal - s.k;
  const lp = t.p - s.p;

  const [meal, setMeal] = useState(() => {
    const h = new Date().getHours();
    return h < 11 ? 0 : h < 16 ? 1 : h < 21 ? 2 : 3;
  });
  const [form, setForm] = useState<{n: string; k: number | null; p: number | null; c: number | null; f: number | null}>({
    n: '',
    k: null,
    p: null,
    c: null,
    f: null,
  });
  const [q, setQ] = useState('');
  const [aiq, setAiq] = useState('');
  const [aiMsg, setAiMsg] = useState('');
  const [busy, setBusy] = useState<'' | 'text' | 'photo'>('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoURL, setPhotoURL] = useState('');
  const [items, setItems] = useState<Estimate[]>([]);
  const [photoMsg, setPhotoMsg] = useState('');

  const addFood = (n: string, k: number, p: number, c: number, f: number, m = meal) => {
    if (!n || !(k >= 0)) {
      toast('Add a name and calories');
      return;
    }
    const item = {id: uid(), n: String(n).slice(0, 80), k: r0(k), p: +(+p || 0).toFixed(1), c: +(+c || 0).toFixed(1), f: +(+f || 0).toFixed(1), meal: m, at: Date.now()};
    const k0 = cur;
    updateWithUndo(D => {
      dayOf(D, k0).meals.push(item);
    }, `Added ${item.n}`);
  };
  const addF = (f: Food | [...Food, 1]) => addFood(f[0], f[1], f[2], f[3], f[4]);

  const estimate = async () => {
    if (!aiq.trim()) return;
    setBusy('text');
    setAiMsg('Estimating…');
    try {
      const v = await estimateFood(aiq.trim());
      setForm({n: String(v.name || aiq).slice(0, 80), k: r0(v.kcal), p: r0(v.protein), c: r0(v.carbs), f: r0(v.fat)});
      setAiMsg((v.note ? v.note + ' ' : '') + 'Check the numbers, then add to log.');
    } catch (e) {
      setAiMsg(aiErrorText(e, 'Could not estimate. Enter the values yourself.'));
    }
    setBusy('');
  };

  const readPhoto = async (file: File | null) => {
    setPhoto(file);
    if (photoURL) URL.revokeObjectURL(photoURL);
    setItems([]);
    if (!file) {
      setPhotoURL('');
      setPhotoMsg('');
      return;
    }
    setPhotoURL(URL.createObjectURL(file));
    setBusy('photo');
    setPhotoMsg('Looking at your meal…');
    try {
      const img = await toDataURL(await shrink(file));
      const v = await estimatePhoto(img, aiq.trim());
      const list = (Array.isArray(v?.items) ? v.items : []).slice(0, 12).map(f => ({
        name: String(f.name || 'Food').slice(0, 80),
        kcal: r0(f.kcal),
        protein: +f.protein || 0,
        carbs: +f.carbs || 0,
        fat: +f.fat || 0,
      }));
      setItems(list);
      setPhotoMsg((v?.note ? v.note + ' ' : '') + (list.length ? 'Photo estimates can be off by 20% or more; use Edit to adjust.' : ''));
    } catch (e) {
      setPhotoMsg(aiErrorText(e, 'Could not read the photo. Try again or enter it by hand.'));
    }
    setBusy('');
  };

  const quick = [...recentFoods(S), ...FOODS].filter(f => !q || f[0].toLowerCase().includes(q.trim().toLowerCase())).slice(0, q ? 40 : 14);
  const next = nextFoods(S, cur);
  const M: [string, number, number, string][] = [
    ['Calories', s.k, t.kcal, ' kcal'],
    ['Protein', s.p, t.p, ' g'],
    ['Carbohydrates', s.c, t.c, ' g'],
    ['Fats', s.f, t.f, ' g'],
  ];
  const foodRow = (f: Food | [...Food, 1]) => (
    <ListItem
      key={f[0]}
      label={f[0]}
      description={`${f.length > 5 ? 'Recent · ' : ''}${macro({p: f[2], c: f[3], f: f[4]})}`}
      endContent={
        <HStack gap={2} vAlign="center">
          <Text hasTabularNumbers color="secondary">
            {f[1]}
          </Text>
          <IconButton size="sm" label={`Add ${f[0]}`} icon={<Icon icon={Plus} />} onClick={() => addF(f)} />
        </HStack>
      }
    />
  );

  return (
    <Grid columns={{minWidth: 340}} gap={4} align="start">
      <VStack gap={4}>
        <Card>
          <VStack gap={3}>
            <Heading level={2}>Nutrition {cur === today() ? 'today' : fmtD(cur)}</Heading>
            <HStack gap={5} wrap="wrap">
              <VStack gap={0}>
                <Text size="4xl" weight="bold" hasTabularNumbers>
                  {Math.abs(r0(lk)).toLocaleString()}
                </Text>
                <Text type="supporting" color="secondary">
                  kcal {lk < 0 ? 'over' : 'left'}
                </Text>
              </VStack>
              <VStack gap={0}>
                <Text size="4xl" weight="bold" hasTabularNumbers color={lp <= 0 ? 'accent' : 'primary'}>
                  {Math.abs(r0(lp))} g
                </Text>
                <Text type="supporting" color="secondary">
                  protein {lp <= 0 ? 'over target' : 'to go'}
                </Text>
              </VStack>
            </HStack>
            {M.map(([n, v, g, u]) => (
              <ProgressBar
                key={n}
                label={n}
                value={Math.min(v, g)}
                max={g || 1}
                variant={v > g * 1.05 && n !== 'Protein' ? 'warning' : 'accent'}
                hasValueLabel
                formatValueLabel={() => `${r0(v).toLocaleString()} / ${r0(g).toLocaleString()}${u}`}
              />
            ))}
          </VStack>
        </Card>

        <Card>
          <VStack gap={2}>
            <Heading level={2}>What to eat next</Heading>
            <Text color="secondary">
              {lk <= 50
                ? 'You have hit your calories for the day.'
                : `${r0(lk).toLocaleString()} kcal and ${Math.max(0, r0(lp))} g protein left.${lp > 20 ? ' Protein-dense picks:' : ' Good options:'}`}
            </Text>
            {next.length > 0 && (
              <List hasDividers edge="flush" density="compact">
                {next.map(foodRow)}
              </List>
            )}
            {lk > 50 && isAIOn(ai) && (
              <HStack>
                <Button
                  size="sm"
                  variant="ghost"
                  label="Ask the coach for a meal idea"
                  onClick={() => askCoach('What should I eat to complete my protein target today?')}
                />
              </HStack>
            )}
          </VStack>
        </Card>

        <Card>
          <VStack gap={3}>
            <Heading level={2}>Meals</Heading>
            {MORDER.map(i => {
              const its = d.meals.filter(x => x.meal === i);
              if (!its.length && i === 4) return null;
              return (
                <VStack key={i} gap={1}>
                  <HStack hAlign="between">
                    <Text weight="semibold">{MEALS[i]}</Text>
                    <Text color="secondary" hasTabularNumbers>
                      {r0(its.reduce((a, x) => a + (+x.k || 0), 0)).toLocaleString()} kcal
                    </Text>
                  </HStack>
                  {its.length ? (
                    <List density="compact" edge="flush">
                      {its.map(x => (
                        <ListItem
                          key={x.id}
                          label={x.n}
                          description={macro(x)}
                          endContent={
                            <HStack gap={2} vAlign="center">
                              <Text hasTabularNumbers>{r0(x.k)}</Text>
                              <IconButton
                                size="sm"
                                variant="ghost"
                                label={`Remove ${x.n}`}
                                icon={<Icon icon="close" />}
                                onClick={() =>
                                  updateWithUndo(D => {
                                    const dd = dayOf(D, cur);
                                    dd.meals = dd.meals.filter(y => y.id !== x.id);
                                  }, `Removed ${x.n}`)
                                }
                              />
                            </HStack>
                          }
                        />
                      ))}
                    </List>
                  ) : (
                    <Text type="supporting" color="secondary">
                      Nothing logged
                    </Text>
                  )}
                </VStack>
              );
            })}
          </VStack>
        </Card>
      </VStack>

      <VStack gap={4}>
        <Card>
          <VStack gap={3}>
            <Heading level={2}>Add food</Heading>
            <SegmentedControl label="Meal" value={String(meal)} onChange={v => setMeal(+v)} size="sm">
              {MORDER.map(i => (
                <SegmentedControlItem key={i} value={String(i)} label={MEALS[i]} />
              ))}
            </SegmentedControl>
            <AINote />
            {ai.state === 'ready' && (
              <VStack gap={2}>
                {ai.images && (
                  <FileInput
                    label="Meal photo"
                    description="Take or choose a photo and the AI estimates what is on the plate."
                    accept="image/*"
                    value={photo}
                    onChange={f => readPhoto(Array.isArray(f) ? f[0] : f)}
                    isLoading={busy === 'photo'}
                    mode="dropzone"
                  />
                )}
                {photoURL && <img src={photoURL} alt="Your meal" style={{maxWidth: '100%', borderRadius: 'var(--radius-md)'}} />}
                {photoMsg && (
                  <Text type="supporting" color="secondary">
                    {photoMsg}
                  </Text>
                )}
                {items.length > 0 && (
                  <List hasDividers edge="flush" density="compact">
                    {items.map((f, i) => (
                      <ListItem
                        key={i}
                        label={f.name}
                        description={`${r0(f.kcal)} kcal · ${macro({p: f.protein, c: f.carbs, f: f.fat})}`}
                        endContent={
                          <HStack gap={1}>
                            <Button
                              size="sm"
                              variant="ghost"
                              label="Edit"
                              onClick={() => setForm({n: f.name, k: f.kcal, p: r0(f.protein), c: r0(f.carbs), f: r0(f.fat)})}
                            />
                            <Button size="sm" label="Add" onClick={() => addFood(f.name, f.kcal, f.protein, f.carbs, f.fat)} />
                          </HStack>
                        }
                      />
                    ))}
                    {items.length > 1 && (
                      <ListItem
                        label="Total"
                        description={`${r0(items.reduce((a, f) => a + (+f.kcal || 0), 0))} kcal`}
                        endContent={
                          <Button
                            size="sm"
                            variant="primary"
                            label={`Add all to ${MEALS[meal]}`}
                            onClick={() => items.forEach(f => addFood(f.name, f.kcal, f.protein, f.carbs, f.fat))}
                          />
                        }
                      />
                    )}
                  </List>
                )}
                <HStack gap={2} vAlign="end">
                  <TextInput
                    label="Describe it"
                    placeholder="e.g. 2 rotis with paneer bhurji"
                    value={aiq}
                    onChange={setAiq}
                    onEnter={estimate}
                    width="100%"
                  />
                  <Button label="Estimate" isLoading={busy === 'text'} isDisabled={!aiq.trim()} onClick={estimate} />
                </HStack>
                {aiMsg && (
                  <Text type="supporting" color="secondary">
                    {aiMsg}
                  </Text>
                )}
                <Divider />
              </VStack>
            )}
            <TextInput label="Food" value={form.n} onChange={n => setForm(x => ({...x, n}))} width="100%" />
            <Grid columns={{minWidth: 84, max: 4}} gap={2}>
              <NumberInput label="Calories" value={form.k} onChange={k => setForm(x => ({...x, k}))} min={0} />
              <NumberInput label="Protein" units="g" value={form.p} onChange={p => setForm(x => ({...x, p}))} min={0} />
              <NumberInput label="Carbs" units="g" value={form.c} onChange={c => setForm(x => ({...x, c}))} min={0} />
              <NumberInput label="Fat" units="g" value={form.f} onChange={f => setForm(x => ({...x, f}))} min={0} />
            </Grid>
            <Button
              label={`Add to ${MEALS[meal]}`}
              variant="primary"
              onClick={() => {
                addFood(form.n.trim(), form.k ?? NaN, form.p ?? 0, form.c ?? 0, form.f ?? 0);
                if (form.n.trim() && (form.k ?? -1) >= 0) setForm({n: '', k: null, p: null, c: null, f: null});
              }}
            />
          </VStack>
        </Card>

        <Card>
          <VStack gap={2}>
            <Heading level={2}>Quick add</Heading>
            <TextInput label="Search foods" isLabelHidden placeholder="Search foods" startIcon="search" value={q} onChange={setQ} hasClear />
            {quick.length ? (
              <List hasDividers edge="flush" density="compact">
                {quick.map(foodRow)}
              </List>
            ) : (
              <Text color="secondary">No match. Type it in above.</Text>
            )}
          </VStack>
        </Card>
      </VStack>
    </Grid>
  );
}

/* ---------- meal plan ---------- */

const cleanMeal = (m: any): PlannedMeal => ({
  meal: String(m?.meal || 'Meal').slice(0, 30),
  name: String(m?.name || '').slice(0, 80),
  items: (Array.isArray(m?.items) ? m.items : []).slice(0, 10).map((x: unknown) => String(x).slice(0, 80)),
  kcal: r0(m?.kcal),
  protein: r0(m?.protein),
  carbs: r0(m?.carbs),
  fat: r0(m?.fat),
});

function MealPlan() {
  const {S, cur, update, updateWithUndo, dayOf} = useStore();
  const ai = useAI();
  const [pref, setPref] = useState<DietPrefs>(S.P?.diet || {cuisine: 'Indian', diet: 'non-vegetarian', budget: 'budget-friendly', n: '5'});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState<number | 'plan' | null>(null);
  const mp = S.P?.mealplan;

  const create = async () => {
    setBusy('plan');
    setMsg('Planning your day…');
    try {
      const t = targets(S.P);
      const v = await makeMealPlan({kcal: t.kcal, p: t.p, c: t.c, f: t.f}, pref);
      if (!v || !Array.isArray(v.meals) || !v.meals.length) throw new Error('empty');
      update(D => {
        D.P = D.P || {kind: 'profile'};
        D.P.diet = pref;
        D.P.mealplan = {
          made: today(),
          meals: v.meals.slice(0, 8).map(cleanMeal),
          grocery: (Array.isArray(v.grocery) ? v.grocery : []).slice(0, 60).map(x => String(x).slice(0, 80)),
        };
        D.P.gchk = [];
      });
      setMsg('Plan ready. Use Swap on any meal for an alternative.');
    } catch (e) {
      setMsg(aiErrorText(e, 'Could not create a plan. Try again.'));
    }
    setBusy(null);
  };

  const swap = async (i: number) => {
    const m = mp!.meals[i];
    setBusy(i);
    setMsg(`Finding another ${m.meal.toLowerCase()}…`);
    try {
      const v = await swapMeal(m, S.P?.diet || pref);
      update(D => {
        D.P!.mealplan!.meals[i] = cleanMeal(v);
      });
      setMsg('Swapped. The grocery list still reflects the original plan.');
    } catch (e) {
      setMsg(aiErrorText(e, 'Could not swap that meal. Try again.'));
    }
    setBusy(null);
  };

  const tot = mp?.meals.reduce((a, m) => ({k: a.k + (+m.kcal || 0), p: a.p + (+m.protein || 0)}), {k: 0, p: 0});

  return (
    <Grid columns={{minWidth: 340}} gap={4} align="start">
      <Card>
        <VStack gap={3}>
          <Heading level={2}>Your preferences</Heading>
          <AINote />
          <Grid columns={2} gap={2}>
            <Selector label="Cuisine" options={['Indian', 'Mixed', 'Western']} value={pref.cuisine} onChange={v => v && setPref(p => ({...p, cuisine: v}))} />
            <Selector
              label="Diet"
              options={[
                {value: 'non-vegetarian', label: 'Non-veg'},
                {value: 'eggetarian', label: 'Eggetarian'},
                {value: 'vegetarian', label: 'Vegetarian'},
              ]}
              value={pref.diet}
              onChange={v => v && setPref(p => ({...p, diet: v}))}
            />
            <Selector
              label="Budget"
              options={[
                {value: 'budget-friendly', label: 'Budget-friendly'},
                {value: 'normal', label: 'Normal'},
              ]}
              value={pref.budget}
              onChange={v => v && setPref(p => ({...p, budget: v}))}
            />
            <Selector label="Meals a day" options={['4', '5', '6']} value={pref.n} onChange={v => v && setPref(p => ({...p, n: v}))} />
          </Grid>
          <Button
            label={mp ? 'Create a new plan' : 'Create plan'}
            variant="primary"
            isDisabled={ai.state !== 'ready'}
            isLoading={busy === 'plan'}
            onClick={create}
          />
          {msg && (
            <Text type="supporting" color="secondary" role="status">
              {msg}
            </Text>
          )}
        </VStack>
      </Card>

      <Card>
        {mp && mp.meals?.length ? (
          <VStack gap={3}>
            <HStack hAlign="between" wrap="wrap" gap={2}>
              <Heading level={2}>Your day of eating</Heading>
              <Text color="secondary">
                {r0(tot!.k).toLocaleString()} kcal · {r0(tot!.p)} g protein
              </Text>
            </HStack>
            {mp.meals.map((m, i) => (
              <VStack key={i} gap={1}>
                {i > 0 && <Divider />}
                <HStack hAlign="between">
                  <Text type="label" color="secondary">
                    {m.meal}
                  </Text>
                  <Text color="secondary" hasTabularNumbers>
                    {r0(m.kcal)} kcal
                  </Text>
                </HStack>
                <Text weight="semibold">{m.name}</Text>
                <Text color="secondary">{m.items.join(' · ')}</Text>
                <Text type="supporting" color="secondary">
                  {macro({p: m.protein, c: m.carbs, f: m.fat})}
                </Text>
                <HStack gap={1}>
                  <Button
                    size="sm"
                    label="Log it"
                    onClick={() =>
                      updateWithUndo(D => {
                        dayOf(D, cur).meals.push({
                          id: uid(),
                          n: m.name,
                          k: r0(m.kcal),
                          p: +m.protein || 0,
                          c: +m.carbs || 0,
                          f: +m.fat || 0,
                          meal: mealIdx(m.meal),
                          at: Date.now(),
                        });
                      }, `Added ${m.name}`)
                    }
                  />
                  {ai.state === 'ready' && (
                    <Button size="sm" variant="ghost" label="Swap" isLoading={busy === i} isDisabled={busy !== null && busy !== i} onClick={() => swap(i)} />
                  )}
                </HStack>
              </VStack>
            ))}
          </VStack>
        ) : (
          <EmptyState
            isCompact
            title="No plan yet"
            description="Choose your preferences and create a plan. It stays here until you make a new one."
          />
        )}
      </Card>
    </Grid>
  );
}

function Grocery() {
  const {S, update, toast} = useStore();
  const g = S.P?.mealplan?.grocery || [];
  const ck = S.P?.gchk || [];
  return (
    <Card maxWidth={640}>
      <VStack gap={3}>
        <HStack hAlign="between" vAlign="center">
          <Heading level={2}>Grocery list</Heading>
          {g.length > 0 && (
            <Button
              size="sm"
              label="Copy list"
              icon={<Icon icon="copy" />}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(g.filter((_, i) => !ck.includes(i)).map(x => '• ' + x).join('\n'));
                  toast('Copied the items left to buy');
                } catch {
                  toast('Could not copy on this device');
                }
              }}
            />
          )}
        </HStack>
        {g.length ? (
          <VStack gap={1}>
            <Text type="supporting" color="secondary">
              For 7 days of your meal plan. {ck.length} of {g.length} ticked.
            </Text>
            {g.map((x, i) => (
              <CheckboxInput
                key={i}
                label={x}
                value={ck.includes(i)}
                onChange={on =>
                  update(D => {
                    D.P = D.P || {kind: 'profile'};
                    const c = new Set(D.P.gchk || []);
                    if (on) c.add(i);
                    else c.delete(i);
                    D.P.gchk = [...c];
                  })
                }
              />
            ))}
          </VStack>
        ) : (
          <EmptyState
            isCompact
            title="No list yet"
            description="Create a meal plan first, and your shopping list appears here."
            actions={<Button label="Go to meal plan" onClick={() => go('diet', 'plan')} />}
          />
        )}
      </VStack>
    </Card>
  );
}

export default function Diet() {
  const {sub} = useRoute();
  const {S} = useStore();
  const ai = useAI();
  // Meal plans and their grocery lists come from the AI service.
  const hasPlan = !!S.P?.mealplan;
  const tabs = TABS.filter(t => t[0] === 'today' || isAIOn(ai) || hasPlan);
  const tab = tabs.some(t => t[0] === sub) ? sub : 'today';
  return (
    <VStack gap={4}>
      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
        <Heading level={1} type="display-3">Diet</Heading>
        {tabs.length > 1 && (
          <SegmentedControl label="Diet section" value={tab} onChange={v => go('diet', v)}>
            {tabs.map(([v, l]) => (
              <SegmentedControlItem key={v} value={v} label={l} />
            ))}
          </SegmentedControl>
        )}
      </HStack>
      {tab === 'today' && <Today />}
      {tab === 'plan' && <MealPlan />}
      {tab === 'grocery' && <Grocery />}
    </VStack>
  );
}
