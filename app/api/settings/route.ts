import { isAuthed } from "@/lib/auth";
import { intervalsConfigured, syncToIntervals } from "@/lib/intervals";
import { buildPlan } from "@/lib/plan";
import { saveSettings, todayIso, type Settings } from "@/lib/progress";

export async function POST(req: Request) {
  const url = new URL(req.url);
  if (!(await isAuthed())) return Response.redirect(new URL("/login", url), 303);
  const v = String((await req.formData()).get("comrades") ?? "hoping");
  const comradesStatus: Settings["comradesStatus"] = v === "in" || v === "out" ? v : "hoping";
  const branch = comradesStatus === "out" ? "capetown" : "comrades";
  await saveSettings({ comradesStatus, branch });
  // Keep Garmin in step with the plan.
  if (intervalsConfigured()) await syncToIntervals(buildPlan(branch), todayIso());
  return Response.redirect(new URL("/settings?saved=1", url), 303);
}
