import { isAuthed } from "@/lib/auth";
import { saveSettings, type Settings } from "@/lib/progress";

export async function POST(req: Request) {
  const url = new URL(req.url);
  if (!(await isAuthed())) return Response.redirect(new URL("/login", url), 303);
  const v = String((await req.formData()).get("comrades") ?? "hoping");
  const comradesStatus: Settings["comradesStatus"] = v === "in" || v === "out" ? v : "hoping";
  await saveSettings({ comradesStatus, branch: comradesStatus === "out" ? "capetown" : "comrades" });
  return Response.redirect(new URL("/settings?saved=1", url), 303);
}
