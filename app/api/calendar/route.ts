import { calendarKey } from "@/lib/auth";
import { addDays } from "@/lib/plan";
import { buildPlan } from "@/lib/plan";
import { getSettings } from "@/lib/progress";
import { PACES } from "@/lib/profile";

// iCalendar feed of every workout, as all-day events. Protected by a secret key in the URL.
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const fold = (line: string) => line.match(/.{1,72}/g)!.join("\r\n ");

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get("key") !== calendarKey()) return new Response("Not found", { status: 404 });
  const plan = buildPlan((await getSettings()).branch);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//run-coach//plan//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Training plan", "REFRESH-INTERVAL;VALUE=DURATION:PT6H"];
  for (const w of plan) {
    for (const d of w.days) {
      if (d.kind === "rest" && !d.extras.length) continue;
      const desc = [
        ...d.steps.map((s) => `• ${s.text}${s.pace && PACES[s.pace].range !== "effort" ? ` (${PACES[s.pace].range}/km)` : ""}`),
        ...d.extras.map((e) => `• ${e}`),
        d.note ?? "",
        `${url.origin}/day/${d.date}`,
      ].filter(Boolean).join("\n");
      const title = d.kind === "strength" ? d.title : `${d.title}${d.extras.length && d.kind !== "rest" ? " + strength" : ""}`;
      lines.push(
        "BEGIN:VEVENT",
        `UID:${d.date}@run-coach`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${d.date.replace(/-/g, "")}`,
        `DTEND;VALUE=DATE:${addDays(d.date, 1).replace(/-/g, "")}`,
        fold(`SUMMARY:${esc(title)}`),
        fold(`DESCRIPTION:${esc(desc)}`),
        "TRANSP:TRANSPARENT",
        "END:VEVENT",
      );
    }
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.join("\r\n"), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store" },
  });
}
