# Run Plan

A private training-plan app in the style of Runna: a fixed week-by-week plan from 30 Nov 2026 to Comrades (13 Jun 2027), with structured workouts and target paces. Your Strava runs tick off each day automatically. It uses no AI and has no running costs.

- **Today:** today's workout with steps and paces, this week's progress (km and a day strip), what's tomorrow, warnings for easy runs done too fast or a low week, and race countdowns.
- **Plan:** all 28 weeks, with planned against actual km and a tick, half-circle or cross for each day.
- **Day pages:** the full workout, what you ran on Strava that day, the pace table, and the strength exercises.
- **Garmin:** the next 2 weeks of workouts, with warm-ups, reps and pace targets, go to your watch through intervals.icu every morning.
- **Settings:** your Comrades status (it switches the plan after Two Oceans to either Comrades or a 3:20 Cape Town attempt), Strava, a calendar subscription, and your pace zones.

## Set up (about 15 minutes)

### 1. Deploy to Vercel
From this folder:

```bash
npx vercel
```

Log in when asked and accept the defaults. Note the domain you get, e.g. `run-plan-xxxx.vercel.app`.

### 2. Strava API app
1. Go to https://www.strava.com/settings/api and create an app (use your Vercel URL as the website).
2. Set **Authorization Callback Domain** to your Vercel domain without `https://`.
3. Copy the **Client ID** and **Client Secret**.

### 3. Database
In the Vercel dashboard: project → **Storage** → **Create Database** → **Upstash for Redis** (free) → connect it to the project. This keeps your Strava login and settings.

### 4. Environment variables
Project → **Settings** → **Environment Variables**:

| Name | Value |
|---|---|
| `STRAVA_CLIENT_ID` | from step 2 |
| `STRAVA_CLIENT_SECRET` | from step 2 |
| `APP_PASSWORD` | a password you choose |

Then:

```bash
npx vercel --prod
```

### 5. Use it
Open the URL on your phone, enter your password, and tap **Connect Strava**. In Safari, Share → **Add to Home Screen** makes it open like an app. In Settings, tap **Add to calendar** to see your workouts in your phone's calendar.

## Garmin (via intervals.icu)
Garmin only lets approved companies send workouts directly, so the app uses intervals.icu (free, Garmin-approved) in between.

1. Make a free account at https://intervals.icu and connect your Garmin, allowing it to send workouts to Garmin.
2. In intervals.icu, set your running threshold pace (about 4:40/km). Without it, pace targets don't reach the watch.
3. Copy your API key: intervals.icu → Settings → Developer Settings.
4. In Vercel, add it as `INTERVALS_API_KEY` and redeploy.
5. In the app: Settings → **Sync to Garmin now**. After that it syncs every morning at 05:00 by itself.

## Running it on your computer

```bash
npm install
```

```bash
npm run dev
```

To connect Strava locally, put `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET` in `.env.local` and set the Strava callback domain to `localhost`.

## Changing the plan
- **Weeks, long runs and sessions:** the week specs in `lib/plan.ts`. Each week is one line: target km, long run, which Wednesday/Friday session, strength. Race weeks are written out day by day.
- **Paces and races:** `lib/profile.ts`.
- **Track sessions:** they rotate through `TRACK_SESSIONS` and `THRESHOLD_SESSIONS` in `lib/plan.ts`. If MAC sets a different session, do theirs.
