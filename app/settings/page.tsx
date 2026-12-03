import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { calendarKey, isAuthed } from "@/lib/auth";
import { getSettings } from "@/lib/progress";
import { PACES } from "@/lib/profile";
import { isConnected } from "@/lib/strava";
import { intervalsConfigured, lastSync } from "@/lib/intervals";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; garmin?: string }> }) {
  if (!(await isAuthed())) redirect("/login");
  const [{ saved, garmin }, settings, connected, h, sync] = await Promise.all([searchParams, getSettings(), isConnected(), headers(), lastSync()]);
  const icu = intervalsConfigured();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const ics = `${proto}://${host}/api/calendar?key=${calendarKey()}`;
  const webcal = ics.replace(/^https?:/, "webcal:");

  return (
    <>
      <h1>Settings</h1>
      {saved && <div className="card ok">Saved. Your plan has been updated.</div>}

      <section className="card">
        <h2>Comrades</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Substitutions run 16–30 March. The plan is the same either way until Two Oceans (4 April); after that it changes.
        </p>
        <form method="post" action="/api/settings" className="radios">
          <label><input type="radio" name="comrades" value="hoping" defaultChecked={settings.comradesStatus === "hoping"} /> Still hoping for a substitution <span className="muted">(plans for Comrades)</span></label>
          <label><input type="radio" name="comrades" value="in" defaultChecked={settings.comradesStatus === "in"} /> I&apos;m in for Comrades</label>
          <label><input type="radio" name="comrades" value="out" defaultChecked={settings.comradesStatus === "out"} /> No Comrades: race Cape Town for 3:20</label>
          <button className="btn" type="submit">Save</button>
        </form>
      </section>

      <section className="card">
        <h2>Strava</h2>
        <p style={{ marginTop: 0 }}>{connected ? "Connected. Runs tick off the plan automatically." : "Not connected."}</p>
        <a className={connected ? "btn ghost" : "btn"} href="/api/strava/connect">{connected ? "Reconnect" : "Connect Strava"}</a>
      </section>

      <section className="card" id="garmin">
        <h2>Garmin</h2>
        {garmin === "ok" && <p className="status done" style={{ marginTop: 0 }}>✓ Sent to Garmin. It can take a few minutes to reach your watch.</p>}
        {garmin === "error" && <p className="status missed" style={{ marginTop: 0, color: "var(--warn)" }}>Sync failed: {sync?.message}</p>}
        {icu ? (
          <>
            <p style={{ marginTop: 0 }}>
              The next 2 weeks of workouts, with paces, go to your Garmin through intervals.icu every morning, and whenever you change your Comrades setting.
            </p>
            {sync && (
              <p className="muted">
                Last sync {new Date(sync.at).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}:{" "}
                {sync.ok ? `${sync.created} new, ${sync.updated} updated, ${sync.unchanged} unchanged` : sync.message}
              </p>
            )}
            <form method="post" action="/api/garmin/sync">
              <button className="btn" type="submit">Sync to Garmin now</button>
            </form>
          </>
        ) : (
          <>
            <p style={{ marginTop: 0 }}>Not set up yet. Your workouts can go to your Garmin watch through intervals.icu (free):</p>
            <ol className="plain-list">
              <li>Make a free account at intervals.icu and connect your Garmin, allowing it to send workouts to Garmin.</li>
              <li>In intervals.icu settings, set your running threshold pace to about 4:40/km, so paces reach the watch.</li>
              <li>Copy your API key from intervals.icu → Settings → Developer Settings.</li>
              <li>Add it in Vercel as <code>INTERVALS_API_KEY</code> and redeploy.</li>
            </ol>
          </>
        )}
      </section>

      <section className="card">
        <h2>Calendar</h2>
        <p style={{ marginTop: 0 }}>See every workout in your phone&apos;s calendar. It updates when the plan changes.</p>
        <a className="btn" href={webcal}>Add to calendar</a>
        <p className="muted" style={{ overflowWrap: "anywhere" }}>Or subscribe to this address in Google Calendar (Other calendars → From URL): {ics}</p>
      </section>

      <section className="card">
        <h2>Training paces</h2>
        <table>
          <tbody>
            {Object.values(PACES).map((p) => (
              <tr key={p.label}>
                <td><b>{p.label}</b><div className="muted">{p.note}</div></td>
                <td className="num">{p.range === "effort" ? "by effort" : p.range}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
