import { icu, intervalsConfigured, syncToIntervals } from "@/lib/intervals";
import { buildPlan } from "@/lib/plan";
import { getSettings, todayIso } from "@/lib/progress";

/** Runs daily (vercel.json) so the next two weeks are always on your Garmin. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  if (!intervalsConfigured()) return Response.json({ skipped: "INTERVALS_API_KEY not set" });
  // TEMPORARY: show how intervals.icu parsed one day's planned workout.
  const debug = new URL(req.url).searchParams.get("debug");
  if (debug && /^\d{4}-\d{2}-\d{2}$/.test(debug)) {
    const evs = (await icu(`/events?oldest=${debug}&newest=${debug}&category=WORKOUT`)) as Record<string, unknown>[];
    return Response.json(evs.map((e) => ({ name: e.name, external_id: e.external_id, description: e.description, workout_doc: e.workout_doc, moving_time: e.moving_time, distance: e.distance })));
  }
  const plan = buildPlan((await getSettings()).branch);
  return Response.json(await syncToIntervals(plan, todayIso()));
}
