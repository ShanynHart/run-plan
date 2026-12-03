import { intervalsConfigured, syncToIntervals } from "@/lib/intervals";
import { buildPlan } from "@/lib/plan";
import { getSettings, todayIso } from "@/lib/progress";

/** Runs daily (vercel.json) so the next two weeks are always on your Garmin. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  if (!intervalsConfigured()) return Response.json({ skipped: "INTERVALS_API_KEY not set" });
  const plan = buildPlan((await getSettings()).branch);
  return Response.json(await syncToIntervals(plan, todayIso()));
}
