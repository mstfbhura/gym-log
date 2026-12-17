// FITCORE AI backend: a Vercel function that holds the Anthropic API key and
// writes the prompts. The browser sends only the person's data.
//
// Environment variables (set in the Vercel project, never in the repo):
//   ANTHROPIC_API_KEY     required
//   FITCORE_ACCESS_CODE   optional; when set, requests must send it in the
//                         x-fitcore-code header, so strangers can't spend your credits
//   FITCORE_ORIGINS       optional; extra allowed origins, comma separated

import Anthropic from '@anthropic-ai/sdk';
import {betaZodOutputFormat} from '@anthropic-ai/sdk/helpers/beta/zod';
import {timingSafeEqual} from 'node:crypto';
import {z} from 'zod';

const MODEL = 'claude-opus-5-5';
const BETAS = ['server-side-fallback-2026-07-01'];

const ORIGINS = [
  'https://mstfbhura.github.io',
  'http://localhost:5173',
  'http://localhost:4173',
  ...(process.env.FITCORE_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),
];

const client = new Anthropic();

/* ---------- helpers ---------- */

function cors(req: Request): Record<string, string> {
  const o = req.headers.get('origin') || '';
  const h: Record<string, string> = {vary: 'origin'};
  if (ORIGINS.includes(o) || o.endsWith('.vercel.app')) {
    h['access-control-allow-origin'] = o;
    h['access-control-allow-headers'] = 'content-type, x-fitcore-code';
    h['access-control-allow-methods'] = 'GET, POST, OPTIONS';
  }
  return h;
}

const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {status, headers: {...cors(req), 'content-type': 'application/json'}});

function codeOk(req: Request) {
  const want = process.env.FITCORE_ACCESS_CODE;
  if (!want) return true;
  const got = Buffer.from(req.headers.get('x-fitcore-code') || '');
  const exp = Buffer.from(want);
  return got.length === exp.length && timingSafeEqual(got, exp);
}

// Best effort per instance: 30 requests a minute per address.
const hits = new Map<string, number[]>();
function limited(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 30;
}

const str = (v: unknown, max: number) => String(v ?? '').slice(0, max);

/* ---------- schemas ---------- */

const Food = z.object({
  name: z.string(),
  kcal: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
});
const Estimate = Food.extend({note: z.string()});
const PhotoResult = z.object({items: z.array(Food), note: z.string()});
const Meal = z.object({
  meal: z.string(),
  name: z.string(),
  items: z.array(z.string()),
  kcal: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
});
const MealPlan = z.object({meals: z.array(Meal), grocery: z.array(z.string())});

async function ask<T extends z.ZodType>(
  schema: T,
  content: Anthropic.Beta.BetaContentBlockParam[],
  effort: 'low' | 'medium',
): Promise<z.infer<T>> {
  const r = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: BETAS,
    fallbacks: 'default',
    output_config: {effort, format: betaZodOutputFormat(schema)},
    messages: [{role: 'user', content}],
  });
  if (r.stop_reason === 'refusal' || !r.parsed_output) throw new Error('no_answer');
  return r.parsed_output as z.infer<T>;
}

/* ---------- tasks ---------- */

type Body = Record<string, any>;

const estimate = (b: Body) =>
  ask(
    Estimate,
    [
      {
        type: 'text',
        text: `Estimate the nutrition of this food as eaten: "${str(b.text, 300)}". Use typical Indian or international portion sizes if not given. Give name as a short name with portion, kcal, and protein, carbs and fat in grams. In note, one short sentence on your assumptions.`,
      },
    ],
    'low',
  );

function photo(b: Body) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.image || ''));
  if (!m || m[1].length > 2_000_000) throw new Error('bad_image');
  const hint = str(b.hint, 300).trim();
  return ask(
    PhotoResult,
    [
      {type: 'image', source: {type: 'base64', media_type: 'image/jpeg', data: m[1]}},
      {
        type: 'text',
        text: `Look at this photo of a meal and estimate its nutrition as eaten.${hint ? ` The person adds: "${hint}".` : ''} Indian dishes are common: recognise rotis, dal, sabzi, rice and curries, and count visible oil and ghee. List each distinct food item with an estimated portion in its name, with kcal and protein, carbs and fat in grams. In note, one short sentence on confidence and what to check. If no food is visible, return no items and the note "No food found in the photo."`,
      },
    ],
    'medium',
  );
}

function mealplan(b: Body) {
  const t = b.targets || {};
  const p = b.prefs || {};
  const n = Math.min(6, Math.max(3, +p.n || 5));
  return ask(
    MealPlan,
    [
      {
        type: 'text',
        text: `Create a one-day meal plan for a person lifting weights to build muscle. Daily targets: ${+t.kcal || 2600} kcal, ${+t.p || 160} g protein, ${+t.c || 300} g carbs, ${+t.f || 70} g fat (stay within 5%). Cuisine: ${str(p.cuisine, 30)}. Diet: ${str(p.diet, 30)}. Budget: ${str(p.budget, 30)}. ${n} meals including one post-workout meal. Use foods sold in ordinary shops and give portions in grams or household measures (katori, cup, scoop). For each meal give meal (one of Breakfast, Lunch, Post-workout, Snack, Dinner), a short dish name, items with quantities, kcal and grams of protein, carbs and fat. In grocery, list each item with its total quantity for 7 days.`,
      },
    ],
    'medium',
  );
}

function swap(b: Body) {
  const m = b.meal || {};
  const p = b.prefs || {};
  const meal = str(m.meal, 30) || 'Meal';
  return ask(
    Meal,
    [
      {
        type: 'text',
        text: `Suggest one alternative ${meal} to replace "${str(m.name, 80)}" with about the same nutrition: ${+m.kcal || 0} kcal, ${+m.protein || 0} g protein, ${+m.carbs || 0} g carbs, ${+m.fat || 0} g fat. Cuisine: ${str(p.cuisine, 30) || 'Indian'}. Diet: ${str(p.diet, 30) || 'non-vegetarian'}. Budget: ${str(p.budget, 30) || 'budget-friendly'}. Make it clearly different from the original. Set meal to "${meal}".`,
      },
    ],
    'low',
  );
}

const COACH = `You are the FITCORE coach: a direct, practical strength and nutrition coach for someone focused on heavy lifting and muscle gain. Use the person's data below to give specific answers with numbers (weights, sets, reps, grams, foods). Indian foods are welcome. Plain text only, no markdown symbols like ** or #. Keep answers under 170 words unless asked for more detail; short lists starting with "- " are fine. This is general guidance, not medical advice; for pain, injury or health conditions, recommend a qualified professional.`;

function coach(req: Request, b: Body) {
  // Clean the history: alternating turns, starting and ending with the person.
  const raw: {role: string; content: unknown}[] = Array.isArray(b.messages) ? b.messages.slice(-12) : [];
  const messages: Anthropic.Beta.BetaMessageParam[] = [];
  for (const m of raw) {
    const role = m.role === 'assistant' ? 'assistant' : 'user';
    const content = str(m.content, role === 'user' ? 1000 : 4000);
    if (!content) continue;
    if (!messages.length && role !== 'user') continue;
    if (messages.length && messages[messages.length - 1].role === role) messages[messages.length - 1].content += '\n\n' + content;
    else messages.push({role, content});
  }
  if (!messages.length || messages[messages.length - 1].role !== 'user') return json(req, {error: 'bad_request'}, 400);

  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 4000,
    betas: BETAS,
    fallbacks: 'default',
    output_config: {effort: 'low'},
    system: [{type: 'text', text: COACH}, {type: 'text', text: 'DATA: ' + str(b.data, 30_000)}],
    messages,
  });
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      try {
        for await (const ev of stream) {
          if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') ctrl.enqueue(enc.encode(ev.delta.text));
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === 'refusal') ctrl.enqueue(enc.encode('\n\nI can’t help with that one. Try asking another way.'));
        ctrl.close();
      } catch (e) {
        console.error('coach stream failed', e);
        ctrl.error(e);
      }
    },
    cancel() {
      stream.abort();
    },
  });
  return new Response(body, {headers: {...cors(req), 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store'}});
}

/* ---------- handlers ---------- */

export function OPTIONS(req: Request) {
  return new Response(null, {status: 204, headers: cors(req)});
}

/** Status check: is the service up, and does it need a code? */
export function GET(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return json(req, {error: 'not_configured'}, 503);
  return json(req, {needsCode: !!process.env.FITCORE_ACCESS_CODE, codeOk: codeOk(req), images: true});
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return json(req, {error: 'not_configured'}, 503);
  if (!codeOk(req)) return json(req, {error: 'bad_code'}, 401);
  if (limited(req)) return json(req, {error: 'rate_limited'}, 429);
  const len = +(req.headers.get('content-length') || 0);
  if (len > 3_000_000) return json(req, {error: 'too_large'}, 413);
  let b: Body;
  try {
    b = await req.json();
  } catch {
    return json(req, {error: 'bad_request'}, 400);
  }
  try {
    switch (b.task) {
      case 'estimate':
        return json(req, await estimate(b));
      case 'photo':
        return json(req, await photo(b));
      case 'mealplan':
        return json(req, await mealplan(b));
      case 'swap':
        return json(req, await swap(b));
      case 'coach':
        return coach(req, b);
      default:
        return json(req, {error: 'bad_request'}, 400);
    }
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json(req, {error: 'rate_limited'}, 429);
    if (e instanceof Error && e.message === 'bad_image') return json(req, {error: 'bad_image'}, 400);
    console.error('ai task failed', b.task, e);
    return json(req, {error: 'error'}, 502);
  }
}
