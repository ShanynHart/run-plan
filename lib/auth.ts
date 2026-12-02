import { cookies } from "next/headers";
import { createHash } from "crypto";

export const AUTH_COOKIE = "coach_auth";

export function passwordHash(pw: string) {
  return createHash("sha256").update(`run-coach:${pw}`).digest("hex");
}

/** Secret key for the calendar feed URL (calendar apps can't log in). */
export function calendarKey() {
  return createHash("sha256").update(`run-coach-ics:${process.env.APP_PASSWORD ?? "dev"}`).digest("hex").slice(0, 24);
}

/** True when APP_PASSWORD is unset (local dev only) or the cookie matches it. */
export async function isAuthed() {
  const pw = process.env.APP_PASSWORD;
  if (!pw) return process.env.NODE_ENV !== "production";
  const c = (await cookies()).get(AUTH_COOKIE)?.value;
  return c === passwordHash(pw);
}
