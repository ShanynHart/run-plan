import { get, set, del } from "./store";

type Tokens = { access_token: string; refresh_token: string; expires_at: number };

export type Activity = {
  id: number;
  name: string;
  sport_type: string;
  start_date_local: string;
  distance: number; // metres
  moving_time: number; // seconds
  elapsed_time: number;
  total_elevation_gain: number;
  average_heartrate?: number;
  max_heartrate?: number;
  suffer_score?: number | null;
  workout_type?: number | null;
  description?: string | null;
};

const TOKEN_KEY = "strava:tokens";
const ACTS_KEY = "strava:activities";

export function stravaAuthUrl(origin: string, state: string) {
  const p = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID ?? "",
    redirect_uri: `${origin}/api/strava/callback`,
    response_type: "code",
    approval_prompt: "auto",
    scope: "read,activity:read_all",
    state,
  });
  return `https://www.strava.com/oauth/authorize?${p}`;
}

async function tokenRequest(body: Record<string, string>): Promise<Tokens> {
  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      ...body,
    }),
  });
  if (!res.ok) throw new Error(`Strava token error ${res.status}: ${await res.text()}`);
  const j = await res.json();
  return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at };
}

export async function exchangeCode(code: string) {
  const t = await tokenRequest({ code, grant_type: "authorization_code" });
  await set(TOKEN_KEY, t);
  await del(ACTS_KEY);
}

export async function isConnected() {
  return (await get<Tokens>(TOKEN_KEY)) !== null;
}

async function accessToken(): Promise<string | null> {
  const t = await get<Tokens>(TOKEN_KEY);
  if (!t) return null;
  if (t.expires_at - 60 > Date.now() / 1000) return t.access_token;
  const fresh = await tokenRequest({ grant_type: "refresh_token", refresh_token: t.refresh_token });
  await set(TOKEN_KEY, fresh);
  return fresh.access_token;
}

async function stravaGet<T>(path: string): Promise<T> {
  const tok = await accessToken();
  if (!tok) throw new Error("Strava is not connected yet. Open the app and tap Connect Strava.");
  const res = await fetch(`https://www.strava.com/api/v3${path}`, {
    headers: { Authorization: `Bearer ${tok}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Strava API error ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

/** Activities from the last `days` days, newest first. Cached for 10 minutes. */
export async function recentActivities(days = 56): Promise<Activity[]> {
  const cached = await get<{ days: number; acts: Activity[] }>(ACTS_KEY);
  if (cached && cached.days >= days) {
    const cutoff = Date.now() - days * 86400_000;
    return cached.acts.filter((a) => Date.parse(a.start_date_local) >= cutoff);
  }
  const after = Math.floor(Date.now() / 1000 - days * 86400);
  const acts: Activity[] = [];
  for (let page = 1; page <= 5; page++) {
    const batch = await stravaGet<Activity[]>(`/athlete/activities?after=${after}&per_page=200&page=${page}`);
    acts.push(...batch);
    if (batch.length < 200) break;
  }
  acts.sort((a, b) => Date.parse(b.start_date_local) - Date.parse(a.start_date_local));
  await set(ACTS_KEY, { days, acts }, 600);
  return acts;
}

export async function activityDetail(id: number) {
  return stravaGet<Activity & { splits_metric?: unknown[]; laps?: unknown[]; private_note?: string }>(
    `/activities/${id}?include_all_efforts=false`,
  );
}

export const isRun = (a: Activity) => /Run/.test(a.sport_type);

export function pace(a: { distance: number; moving_time: number }) {
  if (!a.distance) return "-";
  const secPerKm = a.moving_time / (a.distance / 1000);
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}:${String(s).padStart(2, "0")}/km`;
}

export function hms(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h ? `${h}h${String(m).padStart(2, "0")}` : `${m} min`;
}

/** Compact one-line summary for the coach. Strava's local time is written with a Z but is local. */
export function summarise(a: Activity) {
  const date = a.start_date_local.slice(0, 16).replace("T", " ");
  const parts = [
    `#${a.id}`,
    date,
    a.sport_type,
    `"${a.name}"`,
    a.distance ? `${(a.distance / 1000).toFixed(1)} km` : null,
    hms(a.moving_time),
    a.distance && isRun(a) ? pace(a) : null,
    a.total_elevation_gain ? `${Math.round(a.total_elevation_gain)} m up` : null,
    a.average_heartrate ? `avg HR ${Math.round(a.average_heartrate)}` : null,
    a.suffer_score ? `rel. effort ${a.suffer_score}` : null,
  ];
  return parts.filter(Boolean).join(" | ");
}

/** Monday (local date, YYYY-MM-DD) of the week containing `d`. */
export function mondayOf(d: Date) {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dow = (x.getUTCDay() + 6) % 7;
  x.setUTCDate(x.getUTCDate() - dow);
  return x.toISOString().slice(0, 10);
}

export function weeklyTotals(acts: Activity[]) {
  const weeks = new Map<string, { runKm: number; runs: number; climb: number; longest: number; other: string[] }>();
  for (const a of acts) {
    const wk = mondayOf(new Date(a.start_date_local));
    const w = weeks.get(wk) ?? { runKm: 0, runs: 0, climb: 0, longest: 0, other: [] };
    if (isRun(a)) {
      const km = a.distance / 1000;
      w.runKm += km;
      w.runs += 1;
      w.climb += a.total_elevation_gain || 0;
      w.longest = Math.max(w.longest, km);
    } else {
      w.other.push(a.sport_type);
    }
    weeks.set(wk, w);
  }
  return [...weeks.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
}

/** "Now" shifted to Cape Town wall-clock (UTC+2, no DST), for use with the getUTC* helpers above. */
export const nowSAST = () => new Date(Date.now() + 2 * 3600_000);
