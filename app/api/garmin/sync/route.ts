import { isAuthed } from "@/lib/auth";
import { syncToIntervals } from "@/lib/intervals";
import { buildPlan } from "@/lib/plan";
import { getSettings, todayIso } from "@/lib/progress";

/** "Sync to Garmin now" button on the Settings page. */
export async function POST(req: Request) {
  const url = new URL(req.url);
  if (!(await isAuthed())) return Response.redirect(new URL("/login", url), 303);
  const plan = buildPlan((await getSettings()).branch);
  const r = await syncToIntervals(plan, todayIso());
  return Response.redirect(new URL(`/settings?garmin=${r.ok ? "ok" : "error"}`, url), 303);
}
