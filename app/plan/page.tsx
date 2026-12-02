import Link from "next/link";
import { redirect } from "next/navigation";
import { isAuthed } from "@/lib/auth";
import { DAY_NAMES } from "@/lib/plan";
import { loadProgress } from "@/lib/progress";
import { fmtDate, STATUS_ICON } from "../components";

export const dynamic = "force-dynamic";

export default async function PlanPage() {
  if (!(await isAuthed())) redirect("/login");
  const { plan, today, progressOf, weekActualKm, settings, connected } = await loadProgress();
  const maxKm = Math.max(...plan.map((w) => w.km));

  return (
    <>
      <h1>Your plan</h1>
      <p className="sub">
        {plan.length} weeks to {settings.branch === "comrades" ? "Comrades, 13 June" : "the Cape Town Marathon, 23 May"}.{" "}
        <Link href="/settings">Change</Link>
      </p>

      <section className="card">
        <h2>Weekly km</h2>
        <div className="spark tall">
          {plan.map((w) => {
            const actual = weekActualKm(w);
            const isCur = w.start <= today && today <= w.days[6].date;
            const past = w.days[6].date < today;
            return (
              <div className="col" key={w.start} title={`${w.start}: ${w.km} km planned${past || isCur ? `, ${actual.toFixed(0)} km run` : ""}`}>
                <div className={`b ${w.down ? "down" : ""} ${isCur ? "cur" : ""}`} style={{ height: `${(w.km / maxKm) * 100}%` }}>
                  {connected && (past || isCur) && <div className="actual" style={{ height: `${Math.min(100, (actual / w.km) * 100)}%` }} />}
                </div>
              </div>
            );
          })}
        </div>
        <div className="row muted" style={{ fontSize: ".7rem" }}>
          <span>Dec</span><span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span>
        </div>
      </section>

      {plan.map((w) => {
        const isCur = w.start <= today && today <= w.days[6].date;
        const past = w.days[6].date < today;
        const actual = weekActualKm(w);
        return (
          <details key={w.start} className="card week" open={isCur} id={`w${w.index + 1}`}>
            <summary>
              <div className="row">
                <span>
                  <b>Week {w.index + 1}</b> <span className="muted">· {fmtDate(w.start, { day: "numeric", month: "short" })}</span>
                  {isCur && <span className="pill k-race" style={{ marginLeft: 6 }}>now</span>}
                </span>
                <span className="num">
                  {(past || isCur) && connected ? `${actual.toFixed(0)} / ` : ""}{w.km} km
                </span>
              </div>
              <div className="muted">{w.phase} · {w.focus}</div>
            </summary>
            <table style={{ marginTop: 8 }}>
              <tbody>
                {w.days.map((d) => {
                  const p = progressOf(d);
                  return (
                    <tr key={d.date} className={d.date === today ? "today" : ""}>
                      <td style={{ width: 40 }}><b>{DAY_NAMES[d.dow]}</b></td>
                      <td>
                        <Link href={`/day/${d.date}`} className="plain">{d.title}</Link>
                        {d.hard && <span className="tag">hard</span>}
                        {d.kind === "race" && <span className="tag">race</span>}
                        {d.extras.length > 0 && <div className="muted">🏋️ {d.extras.join(", ")}</div>}
                      </td>
                      <td className={`num st-${p.status}`}>{STATUS_ICON[p.status]} {d.km > 0 ? d.km : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </details>
        );
      })}
    </>
  );
}
