# Gym log

A mobile-first gym and diet tracker in a single HTML file.

- **Today**: calorie ring, protein, carbs and fat against your targets, water and body weight
- **Food**: log meals, quick-add common foods, re-add recent foods, estimate a meal from a photo or a description
- **Train**: weekly plan built from your chosen training days, split and focus; set logging with last-time hints; rest timer
- **Progress**: body weight trend, 14-day calories against target, workouts this week, streak, personal records with estimated 1RM
- **Goals**: targets from the Mifflin-St Jeor formula, with optional manual overrides

## Run it

The site at https://mstfbhura.github.io/gym-log/ opens the app in Claude, where data syncs across devices. `offline.html` is the same app saving to the browser only.

Outside Claude, data is saved in the browser's local storage on that device. The photo and text calorie estimates need Claude, so they are hidden when the page is opened outside Claude.
