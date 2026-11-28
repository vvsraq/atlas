# Atlas.OS

Atlas.OS is a phone-first journal for workouts, nutrition, steps, sleep and hydration. The React, TypeScript and Vite app lives in [pwa](pwa/). Its [screen inventory](pwa/REFERENCE.md) maps the six visual references to routes and controls.

## Run locally

Use Node 24.

```sh
cd pwa
npm ci
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
```

## Browser tests

From `pwa/`, run `npx playwright install chromium`, then `npm run build && npm run test:e2e`. The suite serves the production build under `/atlas/` and checks journal persistence and offline Nutrition in mobile-emulated Chromium. Pull requests to `main` run the suite without deploying.

## GitHub Pages

The Pages action checks and builds the app from `main` and publishes `pwa/dist`. It embeds the full commit SHA in the app and serves it from `build.json`. The manifest, icons, worker and assets load relative to the project URL. Direct links such as `#/nutrition` work on refresh under the GitHub Pages project base path.

The previous app is available under [Classic](https://vvsraq.github.io/atlas/classic/). Its browser records stay in their existing storage key and are accessible on the same browser and origin. The React app uses a separate journal.

## Install on iPhone

Open the [Pages site](https://vvsraq.github.io/atlas/) in Safari. Choose Share → Add to Home Screen. Enable Open as Web App if shown, tap Add, and launch Atlas.OS from its icon.

Demo data opens first. Start in Demo to try the flows, or select **Demo data → Open My Journal** to log your own entries. Entries are stored on this device in this browser or installed app. Live AI, account sync, automatic cloud backup, and wearable integrations are unavailable. Alfred generates local summaries from the active journal.

In **Profile → Privacy & Account**, use **Export backup** to save a private JSON copy. **Import backup** shows the journals in the file before you confirm. Restoring replaces both journals, your profile, goals, and settings on that device.
