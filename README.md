# FITCORE

A personal fitness website for heavy lifting and muscle gain, built with React, Vite and the Astryx design system.

- **Home**: today's workout, calories and protein left, daily fitness score, consistency streak, water, daily checklist
- **Workout**: planned session with progressive overload suggestions, a full-screen live workout mode, PPL / bro / upper-lower / full body / custom splits, muscle map with recovery and weekly sets, exercise library with form cues, rest timer
- **Diet**: macro dashboard, what to eat next, Indian and gym foods, meal photo and text calorie estimates, AI meal plans with swaps, weekly grocery list
- **Progress**: achievements, strength charts, body weight and measurements, progress photos with then-and-now comparison, 14-day calories, personal records
- **Coach**: chat with an AI coach that sees your training, food and body data
- **Goals**: profile and targets, water and supplements, AI access code, backup and restore

Data is saved in the browser's local storage on each device (key `gymlog.v1`). Use **Goals → Data** to download a backup and restore it on another device.

## Develop

```bash
npm install
```

```bash
npm run dev
```

`npm run build` type-checks the app and the API, then builds to `dist/`.

## Deploy

The site and the AI service deploy separately.

### Website (GitHub Pages)

`.github/workflows/pages.yml` builds and publishes the site on every push to `main`.

1. In the repo's **Settings → Pages**, set **Source** to **GitHub Actions**.
2. In **Settings → Secrets and variables → Actions → Variables**, add `FITCORE_API_URL` with the AI service's URL (for example `https://gym-log.vercel.app`). Without it the site works, but the AI features stay off.

### AI service (Vercel)

`api/ai.ts` is a Vercel function that holds the Anthropic API key, so the key never reaches the browser. It powers the coach, meal plans, swaps and the photo and text calorie estimates.

1. Import this repo as a Vercel project. Vercel also builds the website, which then uses the service on the same origin.
2. In the project's **Settings → Environment Variables**, add:
   - `ANTHROPIC_API_KEY` (required)
   - `FITCORE_ACCESS_CODE` (optional): when set, the site asks for this code before using AI, so strangers can't spend your credits
   - `FITCORE_ORIGINS` (optional): extra allowed origins, comma separated

The service limits each visitor to 30 requests a minute and accepts images up to 2 MB.
