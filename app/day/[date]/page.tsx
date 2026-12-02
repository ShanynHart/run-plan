import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isAuthed } from "@/lib/auth";
import { addDays, findDay } from "@/lib/plan";
import { loadProgress } from "@/lib/progress";
import { PACES } from "@/lib/profile";
import { ActivityRows, fmtDate, StrengthDetail, WorkoutCard } from "../../components";

export const dynamic = "force-dynamic";

export default async function DayPage({ params }: { params: Promise<{ date: string }> }) {
  if (!(await isAuthed())) redirect("/login");
  const { date } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) notFound();
  const { plan, progressOf } = await loadProgress();
  const found = findDay(plan, date);
  if (!found) notFound();
  const p = progressOf(found.day);
  const prev = findDay(plan, addDays(date, -1));
  const next = findDay(plan, addDays(date, 1));
  const paceKeys = [...new Set(found.day.steps.map((s) => s.pace).filter((k) => k !== undefined))];

  return (
    <>
      <div className="row">
        {prev ? <Link href={`/day/${prev.day.date}`}>‹ {fmtDate(prev.day.date, { weekday: "short" })}</Link> : <span />}
        <Link href={`/plan#w${found.week.index + 1}`} className="muted">Week {found.week.index + 1}</Link>
        {next ? <Link href={`/day/${next.day.date}`}>{fmtDate(next.day.date, { weekday: "short" })} ›</Link> : <span />}
      </div>
      <h1>{fmtDate(date)}</h1>
      <p className="sub">{found.week.phase} · {found.week.focus}</p>
      <WorkoutCard p={p} big link={false} />
      <ActivityRows p={p} />
      {paceKeys.length > 0 && (
        <section className="card">
          <h2>Paces</h2>
          <table>
            <tbody>
              {paceKeys.map((k) => (
                <tr key={k}>
                  <td><b>{PACES[k].label}</b><div className="muted">{PACES[k].note}</div></td>
                  <td className="num">{PACES[k].range === "effort" ? "by effort" : `${PACES[k].range}/km`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <StrengthDetail extras={found.day.extras} />
    </>
  );
}
