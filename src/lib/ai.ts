// Calls the FITCORE AI backend (api/ai.ts). The backend holds the Anthropic
// API key and writes the prompts; the browser only sends the person's data.

import {useSyncExternalStore} from 'react';

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '';
const URL_ = BASE + '/api/ai';
const CODE_KEY = 'fitcore.aicode';

export type AIStatus = {state: 'checking' | 'ready' | 'needs-code' | 'off'; images: boolean};

let status: AIStatus = {state: 'checking', images: false};
const listeners = new Set<() => void>();
const set = (s: AIStatus) => {
  status = s;
  listeners.forEach(l => l());
};

export const getCode = () => {
  try {
    return localStorage.getItem(CODE_KEY) || '';
  } catch {
    return '';
  }
};

export async function checkAI() {
  try {
    const r = await fetch(URL_, {headers: {'x-fitcore-code': getCode()}});
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    set({state: j.needsCode && !j.codeOk ? 'needs-code' : 'ready', images: !!j.images});
  } catch {
    set({state: 'off', images: false});
  }
}

export async function setCode(code: string) {
  try {
    localStorage.setItem(CODE_KEY, code.trim());
  } catch {
    // Private mode.
  }
  await checkAI();
  return status.state === 'ready';
}

/** True when an AI service answered, even if it still needs a code. */
export const isAIOn = (s: AIStatus) => s.state === 'ready' || s.state === 'needs-code';

export const useAI = () =>
  useSyncExternalStore(
    l => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
  );

export class AIError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
  }
}

async function post(body: object) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: {'content-type': 'application/json', 'x-fitcore-code': getCode()},
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    let code = 'error';
    try {
      code = (await r.json()).error || code;
    } catch {
      // Not JSON.
    }
    if (code === 'bad_code') set({...status, state: 'needs-code'});
    throw new AIError(code, code);
  }
  return r;
}

const postJSON = async <T,>(body: object): Promise<T> => (await post(body)).json();

export type Estimate = {name: string; kcal: number; protein: number; carbs: number; fat: number; note?: string};

export const estimateFood = (text: string) => postJSON<Estimate>({task: 'estimate', text});

export const estimatePhoto = (image: string, hint: string) =>
  postJSON<{items: Estimate[]; note?: string}>({task: 'photo', image, hint});

export const makeMealPlan = (targets: object, prefs: object) =>
  postJSON<{meals: any[]; grocery: string[]}>({task: 'mealplan', targets, prefs});

export const swapMeal = (meal: object, prefs: object) => postJSON<any>({task: 'swap', meal, prefs});

/** Ask the coach. Streams text into onText and resolves with the full answer. */
export async function askCoachAI(
  messages: {role: 'user' | 'assistant'; content: string}[],
  data: string,
  onText: (text: string) => void,
) {
  const r = await post({task: 'coach', messages, data});
  const reader = r.body!.getReader();
  const dec = new TextDecoder();
  let text = '';
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    text += dec.decode(value, {stream: true});
    onText(text);
  }
  return text;
}

export const aiErrorText = (e: unknown, fallback: string) =>
  e instanceof AIError && e.code === 'rate_limited'
    ? 'Too many requests. Try again in a minute.'
    : e instanceof AIError && e.code === 'bad_code'
      ? 'The AI access code is missing or wrong. Enter it in Goals and settings.'
      : fallback;
