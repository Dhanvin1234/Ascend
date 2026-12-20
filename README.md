# Potty Off

An offline-first gym workout tracker that installs on your iPhone from Safari. Everything is stored on the phone (IndexedDB via Dexie). No account, no server, no tracking.

**Features:** workout logging with warm-up/drop/failure sets, RPE, previous-session values, auto rest timer and Wake Lock; 161 built-in exercises plus your own; routines with folders and four starter programs; history calendar; per-exercise charts (estimated 1RM, best set, volume); PR detection with a celebration; weekly sets per muscle; body weight log; strength ranks (Foothill → Trail → Ridge → Crag → Peak → Summit → Apex); weekly goal, streak and muscle heat map; shareable summary card; plate, 1RM and warm-up calculators; kg/lb; JSON backup and restore.

## Install on your iPhone

1. Open **https://dhanvin1234.github.io/Ascend/** in **Safari** (not Chrome; iOS only installs web apps from Safari).
2. Tap the **Share** button (square with an arrow).
3. Scroll down and tap **Add to Home Screen**, then **Add**.
4. Open Ascend from the new Home Screen icon. It runs full screen with no Safari bar.
5. Open it once while online. After that it works fully offline.

## Everyday use

1. The first time you open the app, you set up your profile: name, units, sex, body weight, split (or build a custom one), reminder time and install. After that, an optional tour shows you around. You can replay the tour from Profile, and edit your profile there too.
5. Gym reminders: "Add reminders to Calendar" puts a weekly repeating alert in the iPhone Calendar for each training day, and it fires even when the app is closed. With notifications turned on in the installed app, you also get a nudge when you open it on a training day you haven't trained yet. iPhone web apps cannot schedule their own notifications without a server.
2. Pick a split on the Workout tab, such as PPL, PPL + Upper/Lower, Upper/Lower, Arnold or Batman, or give each day a workout yourself. **Calendar** lets you plan any date, either every week or just once.
3. Each day, tap **Start today's workout** on Home. Enter the weight and reps, then tick each set. Next week those numbers are filled in for you.
4. Inside a day, tap **⋯** on an exercise to swap, move or remove it, and tap **Add exercise** to add one.

## Back up your data

Your workouts live only on this phone. If you delete the app from the Home Screen or clear Safari website data, they are gone.

- **Export:** Profile → Settings & backup → **Export**. On iPhone this opens the share sheet; choose **Save to Files** (for example iCloud Drive). The file is `ascend-backup-YYYY-MM-DD.json`.
- **Restore:** Profile → Settings & backup → **Import**, pick the file, then choose **Merge with my data** or **Replace all my data**.

Export after every few workouts, and always before changing phones.

## Run it locally

Requires Node 20+.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # calculation and data tests (Vitest)
npm run build      # production build in dist/
npm run preview    # serve the production build, including the service worker
```

## Redeploy

The app is a static site. The build reads `BASE_PATH` for the URL path it is served from.

**GitHub Pages** (current host: https://dhanvin1234.github.io/Ascend/): push to `main`. The workflow in `.github/workflows/deploy.yml` runs the tests, builds with `BASE_PATH=/<repo-name>/` and publishes `dist/` to the `gh-pages` branch, which Pages serves (Settings → Pages → Deploy from a branch → `gh-pages`).

**Vercel:** import the repo in Vercel (framework preset Vite, build `npm run build`, output `dist`). Every push to `main` redeploys. `BASE_PATH` stays unset (root path).

After a redeploy, the installed app picks up the new version the next time it is opened while online (it may need one more close and reopen).

## Project layout

```
src/
  db/            Dexie schema, types, seeding
  data/          exercise library and starter programs
  lib/calc/      pure calculations: 1RM, plates, warm-ups, PRs, ranks, volume, streaks (tested)
  lib/           workout actions, backup, share card, sound, haptics
  pages/         screens (Home, Workout, History, Progress, Profile, ...)
  components/    UI building blocks (sheets, charts, body map, badges)
public/          icons and iOS splash screens
```

## Notes and limits on iPhone

- The rest timer keeps correct time when the phone is locked, but a web app cannot ring while locked. It alerts you when you open the app again.
- Haptics use the iOS 18+ system switch tick; older iOS versions get sound only.
- Strength-rank thresholds live in `src/lib/calc/ranks.ts` (`STANDARDS`) and can be edited.
