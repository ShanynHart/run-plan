import { cookies } from "next/headers";
import { AUTH_COOKIE, passwordHash } from "@/lib/auth";

export async function POST(req: Request) {
  const form = await req.formData();
  const pw = String(form.get("password") ?? "");
  const expected = process.env.APP_PASSWORD;
  const url = new URL(req.url);
  if (!expected || pw !== expected) return Response.redirect(new URL("/login?error=1", url), 303);
  (await cookies()).set(AUTH_COOKIE, passwordHash(pw), {
    httpOnly: true,
    secure: url.protocol === "https:",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return Response.redirect(new URL("/", url), 303);
}
