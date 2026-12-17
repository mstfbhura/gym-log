// Saved data. The shape matches the original app's `gymlog.v1` local storage
// entry, so data saved by the old offline page loads here unchanged.

export type MealItem = {
  id: string;
  /** Name. */
  n: string;
  /** Calories. */
  k: number;
  /** Protein, carbs, fat in grams. */
  p: number;
  c: number;
  f: number;
  /** Index into MEALS. */
  meal: number;
  at: number;
};

export type SetEntry = {
  id: string;
  ex: string;
  /** Weight in kg. */
  w: number;
  /** Reps. */
  r: number;
  at: number;
};

export type Day = {
  kind: 'day';
  date: string;
  weight: number | null;
  meals: MealItem[];
  sets: SetEntry[];
  /** Glasses of 250 ml. */
  water: number;
  /** Checklist: supplement names, plus `workout`. */
  chk: Record<string, boolean>;
  meas: {chest?: number | null; arm?: number | null; waist?: number | null};
};

export type CustomDay = {n: string; ex: string[]};

export type Plan = {
  /** JS weekday numbers (0 = Sunday). */
  wd: number[];
  split: string;
  focus: string;
  /** Pick the split from the number of training days. */
  auto?: boolean;
  custom?: CustomDay[];
};

export type PlannedMeal = {
  meal: string;
  name: string;
  items: string[];
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type DietPrefs = {cuisine: string; diet: string; budget: string; n: string};

export type Profile = {
  kind: 'profile';
  sex?: 'm' | 'f';
  age?: number | null;
  /** Height in cm. */
  ht?: number | null;
  /** Weight in kg. */
  wt?: number | null;
  /** Goal weight in kg. */
  gw?: number | null;
  /** Activity factor, as a string or number (e.g. 1.55). */
  act?: number | string | null;
  /** Daily kcal adjustment (e.g. -500). */
  goal?: number | string | null;
  /** Target overrides. */
  ovr?: Partial<Record<'kcal' | 'p' | 'c' | 'f', number>>;
  /** Water goal in litres. */
  water?: number | null;
  supps?: string[];
  plan?: Plan;
  diet?: DietPrefs;
  mealplan?: {made: string; meals: PlannedMeal[]; grocery: string[]};
  /** Ticked grocery items, by index. */
  gchk?: number[];
};

export type Photo = {kind: 'photo'; id: string; date: string; img: string};

export type CoachMessage = {r: 'u' | 'a'; t: string};

export type AppData = {
  P: Profile | null;
  D: Record<string, Day>;
  PH: Photo[];
  CO: CoachMessage[];
};

export type Targets = {
  kcal: number;
  p: number;
  c: number;
  f: number;
  /** True while the profile is incomplete and defaults are used. */
  est: boolean;
  bmr?: number;
  tdee?: number;
};

export type Session = {n: string; ex: [string, 0 | 1][]};
