import Link from "next/link";
import { redirect } from "next/navigation";
import { isAuthed } from "@/lib/auth";
import { addDays, findDay } from "@/lib/plan";
import { loadProgress } from "@/lib/progress";
import { RACES } from "@/lib/profile";
import { hasPersistentStore } from "@/lib/store";
import { isRun, pace } from "@/lib/strava";
import { fmtDate, WeekStrip, WorkoutCard } from "./components";

export const dynamic = "force-dynamic";

const EASY_FASTER_THAN = 5 * 60 + 30; // an easy/recovery run quicker than 5:30/km gets flagged

export default async function Today({ searchParams }: { searchParams: Promise<{ strava?: string }> }) {
  if (!(await isAuthed())) redirect("/login");
  const { strava } = await searchParams;
  const { plan, today, connected, stravaError, progressOf, weekActualKm, byDate, settings } = await loadProgress();

  const found = findDay(plan, today);
  const before = today < plan[0].days[0].date;
  const after = !found && !before;

  const todayP = found ? progressOf(found.day) : null;
  const tomorrow = findDay(plan, addDays(today, 1));
  const week = found?.week;
  const weekDays = week?.days.map(progressOf) ?? [];
  const weekKm = week ? weekActualKm(week) : 0;

  const lastWeek = week && week.index > 0 ? plan[week.index - 1] : null;
  const lastWeekKm = lastWeek ? weekActualKm(lastWeek) : 0;
  const lastWeekLow = connected && lastWeek && lastWeekKm < lastWeek.km * 0.7;

  // Easy days run too fast, last 14 days
  const tooFast = plan
    .flatMap((w) => w.days)
    .filter((d) => d.date <= today && d.date > addDays(today, -14) && (d.kind === "easy" || d.kind === "recovery"))
    .flatMap((d) => (byDate.get(d.date) ?? []).filter(isRun).map((a) => ({ d, a })))
    .filter(({ a }) => a.distance > 4000 && a.moving_time / (a.distance / 1000) < EASY_FASTER_THAN);

  const races = RACES.filter((r) => settings.branch === "comrades" || r.key !== "comrades")
    .map((r) => ({ ...r, days: Math.round((Date.parse(r.date) - Date.parse(today)) / 86400_000) }))
    .filter((r) => r.days >= 0);

  return (
    <>
      <h1>{fmtDate(today)}</h1>
      {week && (
        <p className="sub">
          Week {week.index + 1} of {plan.length} · {week.phase} · <Link href="/plan">full plan</Link>
        </p>
      )}

      {!hasPersistentStore && (
        <div className="card alert">
          <b>No database connected.</b> <span className="muted">Strava login and settings reset when the server restarts. Add Upstash Redis in Vercel → Storage.</span>
        </div>
      )}
      {strava === "connected" && <div className="card ok">Strava connected. Your runs will tick off the plan.</div>}
      {strava === "error" && <div className="card alert">Strava connection failed. Try again.</div>}
      {!connected && (
        <div className="card">
          <p style={{ marginTop: 0 }}>Connect Strava so your runs tick off the plan automatically.</p>
          <a className="btn" href="/api/strava/connect">Connect Strava</a>
        </div>
      )}
      {stravaError && <div className="card alert">Strava: {stravaError}</div>}

      {before && <div className="card">Your plan starts on {fmtDate(plan[0].days[0].date)}.</div>}
      {after && <div className="card">Plan complete. Well done. 🎉</div>}

      {todayP && <WorkoutCard p={todayP} big />}

      {week && (
        <section className="card">
          <div className="row">
            <h2>This week</h2>
            <span className="muted">{weekKm.toFixed(1)} / {week.km} km</span>
          </div>
          <div className="bar"><div style={{ width: `${Math.min(100, (weekKm / week.km) * 100)}%` }} /></div>
          <p className="muted" style={{ margin: "6px 0 10px" }}>{week.focus}</p>
          <WeekStrip days={weekDays} today={today} />
        </section>
      )}

      {lastWeekLow && lastWeek && (
        <section className="card warnbox">
          <b>Last week: {lastWeekKm.toFixed(0)} of {lastWeek.km} km.</b>
          <p className="muted" style={{ marginBottom: 0 }}>
            Don&apos;t try to make it up this week. If you were ill or injured, ease into this week with the easy runs first and skip one hard session.
          </p>
        </section>
      )}

      {tooFast.length > 0 && (
        <section className="card warnbox">
          <h2>Easy days that weren&apos;t easy</h2>
          {tooFast.map(({ d, a }) => (
            <div key={a.id} className="row" style={{ padding: "3px 0" }}>
              <span>{fmtDate(d.date, { weekday: "short", day: "numeric", month: "short" })} · {a.name}</span>
              <span className="num">{(a.distance / 1000).toFixed(1)} km @ {pace(a)}</span>
            </div>
          ))}
          <p className="muted" style={{ marginBottom: 0 }}>Easy is 5:50–6:20/km. Save the speed for Wednesday and Friday.</p>
        </section>
      )}

      {tomorrow && (
        <section className="card">
          <h2>Tomorrow</h2>
          <Link href={`/day/${tomorrow.day.date}`} className="plain row">
            <span>{tomorrow.day.title}</span>
            <span className="muted">{tomorrow.day.km > 0 ? `${tomorrow.day.km} km` : ""} ›</span>
          </Link>
        </section>
      )}

      <section style={{ marginBottom: 14 }}>
        <h2>Races</h2>
        <div className="races">
          {races.map((r) => (
            <div className="race" key={r.key}>
              <div className="days">{r.days}<span className="muted"> days</span></div>
              <div className="name">{r.name}</div>
              <div className="meta">{fmtDate(r.date, { day: "numeric", month: "short", year: "numeric" })}</div>
              <div className="meta">{r.role}</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
