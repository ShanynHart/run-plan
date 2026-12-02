import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { isAuthed } from "@/lib/auth";
import { stravaAuthUrl } from "@/lib/strava";

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (!(await isAuthed())) return Response.redirect(new URL("/login", url), 303);
  const state = randomBytes(16).toString("hex");
  (await cookies()).set("strava_state", state, { httpOnly: true, sameSite: "lax", maxAge: 600, path: "/" });
  return Response.redirect(stravaAuthUrl(url.origin, state), 303);
}
