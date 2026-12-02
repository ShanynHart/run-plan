import { cookies } from "next/headers";
import { isAuthed } from "@/lib/auth";
import { exchangeCode } from "@/lib/strava";

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (!(await isAuthed())) return Response.redirect(new URL("/login", url), 303);
  const jar = await cookies();
  const expected = jar.get("strava_state")?.value;
  jar.delete("strava_state");
  const code = url.searchParams.get("code");
  if (!code || !expected || url.searchParams.get("state") !== expected) {
    return Response.redirect(new URL("/?strava=error", url), 303);
  }
  try {
    await exchangeCode(code);
  } catch (e) {
    console.error(e);
    return Response.redirect(new URL("/?strava=error", url), 303);
  }
  return Response.redirect(new URL("/?strava=connected", url), 303);
}
