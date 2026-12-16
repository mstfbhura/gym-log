# FITCORE

A personal fitness app for heavy lifting and muscle gain, in a single HTML file.

- **Home**: today's workout, calories and protein left, daily fitness score, consistency streak, water, supplement checklist
- **Workout**: planned session with progressive overload suggestions, PPL / bro / upper-lower / full body / custom splits, muscle map with recovery and weekly sets, exercise library with form cues, rest timer
- **Diet**: macro dashboard, what to eat next, Indian and gym foods, meal photo and text calorie estimates, AI meal plans with swaps, weekly grocery list
- **Progress**: strength charts, body weight and measurements, progress photos with then-and-now comparison, 14-day calories, personal records
- **Coach**: chat with an AI coach that sees your training, food and body data

## Run it

The site at https://mstfbhura.github.io/gym-log/ opens the app in Claude, where data syncs across devices. `offline.html` is the same app saving to the browser only.

Outside Claude, data is saved in the browser's local storage on that device. The photo and text calorie estimates need Claude, so they are hidden when the page is opened outside Claude.

## Updates

The home screen icon opens this launcher, which forwards to the FITCORE artifact on Claude. That link never changes, so every update to the artifact reaches the icon automatically. `offline.html` updates when this repo is pushed. Keep the artifact link, `start_url` and the launcher's file name unchanged so existing home screen icons keep working.
