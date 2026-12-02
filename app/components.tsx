import Link from "next/link";
import { PACES } from "@/lib/profile";
import { DAY_NAMES, STRENGTH_DETAIL, type Workout } from "@/lib/plan";
import type { DayProgress, DayStatus } from "@/lib/progress";
import { hms, isRun, pace } from "@/lib/strava";

export const KIND_LABEL: Record<Workout["kind"], string> = {
  rest: "Rest",
  strength: "Strength",
  recovery: "Recovery",
  easy: "Easy",
  track: "Speed",
  threshold: "Threshold",
  hills: "Hills",
  long: "Long run",
  race: "Race",
};

export const STATUS_ICON: Record<DayStatus, string> = {
  done: "✓",
  partial: "◐",
  missed: "✕",
  today: "●",
  upcoming: "",
  rest: "",
  extra: "+",
};

export function fmtDate(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-ZA", { ...opts, timeZone: "UTC" });
}

export function KindPill({ kind, hard }: { kind: Workout["kind"]; hard?: boolean }) {
  return <span className={`pill k-${kind}`}>{KIND_LABEL[kind]}{hard && kind !== "race" ? " · hard" : ""}</span>;
}

export function WorkoutCard({ p, big = false, link = true }: { p: DayProgress; big?: boolean; link?: boolean }) {
  const { day } = p;
  const title = (
    <div className="row" style={{ alignItems: "flex-start" }}>
      <div>
        <KindPill kind={day.kind} hard={day.hard} />
        <div className={big ? "wtitle big-title" : "wtitle"}>{day.title}</div>
      </div>
      {day.km > 0 && <div className="wkm">{day.km}<span className="muted"> km</span></div>}
    </div>
  );
  return (
    <section className={`card workout k-border-${day.kind}`}>
      {link ? <Link href={`/day/${day.date}`} className="plain">{title}</Link> : title}
      <ol className="steps">
        {day.steps.map((s, i) => (
          <li key={i}>
            {s.text}
            {s.pace && PACES[s.pace].range !== "effort" && <span className="pace">{PACES[s.pace].range}</span>}
          </li>
        ))}
      </ol>
      {day.extras.map((e) => (
        <div key={e} className="extra">🏋️ {e}</div>
      ))}
      {day.note && <p className="note">{day.note}</p>}
      <StatusLine p={p} />
    </section>
  );
}

export function StatusLine({ p }: { p: DayProgress }) {
  const runs = p.acts.filter(isRun);
  if (p.status === "done") return <div className="status done">✓ Done: {p.runKm.toFixed(1)} km{runs[0] ? ` @ ${pace(sumRun(runs))}` : ""}</div>;
  if (p.status === "partial") return <div className="status partial">◐ {p.runKm.toFixed(1)} of {p.day.km} km</div>;
  if (p.status === "missed") return <div className="status missed">Missed. Don&apos;t make it up; just carry on.</div>;
  if (p.status === "extra") return <div className="status partial">+ {p.runKm.toFixed(1)} km on a rest day</div>;
  if (p.status === "today" && p.runKm > 0) return <div className="status partial">◐ {p.runKm.toFixed(1)} of {p.day.km} km so far</div>;
  return null;
}

function sumRun(runs: { distance: number; moving_time: number }[]) {
  return runs.reduce((s, a) => ({ distance: s.distance + a.distance, moving_time: s.moving_time + a.moving_time }), { distance: 0, moving_time: 0 });
}

export function ActivityRows({ p }: { p: DayProgress }) {
  if (!p.acts.length) return null;
  return (
    <section className="card">
      <h2>From Strava</h2>
      <table>
        <tbody>
          {p.acts.map((a) => (
            <tr key={a.id}>
              <td>
                <a href={`https://www.strava.com/activities/${a.id}`} target="_blank" rel="noreferrer">{a.name}</a>
                <div className="muted">{a.sport_type}{a.average_heartrate ? ` · avg HR ${Math.round(a.average_heartrate)}` : ""}{a.total_elevation_gain ? ` · ${Math.round(a.total_elevation_gain)} m up` : ""}</div>
              </td>
              <td className="num">
                {a.distance ? `${(a.distance / 1000).toFixed(1)} km` : hms(a.moving_time)}
                {isRun(a) && a.distance ? <div className="muted">{pace(a)}</div> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function StrengthDetail({ extras }: { extras: string[] }) {
  const items = extras.flatMap((e) => Object.entries(STRENGTH_DETAIL).filter(([k]) => e.startsWith(k)));
  if (!items.length) return null;
  return (
    <>
      {items.map(([k, lines]) => (
        <section className="card" key={k}>
          <h2>{k}</h2>
          <ul className="plain-list">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
        </section>
      ))}
    </>
  );
}

export function WeekStrip({ days, today }: { days: DayProgress[]; today: string }) {
  return (
    <div className="strip">
      {days.map((p) => (
        <Link key={p.day.date} href={`/day/${p.day.date}`} className={`sday s-${p.status} ${p.day.date === today ? "is-today" : ""}`}>
          <span className="sname">{DAY_NAMES[p.day.dow]}</span>
          <span className={`sdot k-bg-${p.day.kind}`}>{STATUS_ICON[p.status]}</span>
          <span className="skm">{p.day.km > 0 ? p.day.km : ""}</span>
        </Link>
      ))}
    </div>
  );
}
