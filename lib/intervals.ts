// Sends planned workouts to intervals.icu, which forwards them to Garmin Connect
// and the watch. Needs INTERVALS_API_KEY (intervals.icu → Settings → Developer Settings).

import { PACES, type PaceKey } from "./profile";
import { addDays, type Step, type Week, type Workout } from "./plan";
import { get, set } from "./store";

const BASE = "https://intervals.icu/api/v1/athlete/0"; // 0 = the athlete who owns the key
const MARK = "Run Plan workout";
const SYNC_KEY = "intervals:lastSync";

export const intervalsConfigured = () => !!process.env.INTERVALS_API_KEY;

// ---------- workout text ----------

const mid = (a: string, b?: string) => (b ? (parseFloat(a) + parseFloat(b)) / 2 : parseFloat(a));
const r1 = (n: number) => String(Math.round(n * 10) / 10);

/** "5:50–6:20" → " 5:50/km-6:20/km Pace" (empty for effort-based paces) */
function target(pace?: PaceKey) {
  if (!pace) return "";
  const range = PACES[pace].range;
  if (!/\d:\d\d/.test(range)) return "";
  const [a, b] = range.split(/[–-]/);
  return b ? ` ${a}/km-${b}/km Pace` : ` ${a}/km Pace`;
}

/** Length of one rep in intervals.icu syntax: 400 m → 400mtr, 1 km → 1km, 10 min → 10m, 90 s → 90s */
function amount(n: number, unit: string) {
  if (unit === "km") return `${r1(n)}km`;
  if (unit === "m") return n >= 1000 ? `${r1(n / 1000)}km` : `${Math.round(n)}mtr`;
  if (unit === "min") return `${r1(n)}m`.replace(".5m", "m30s");
  return `${Math.round(n)}s`;
}

const label = (s: string) =>
  s
    .replace(/[0-9:()~+,]/g, " ")
    .replace(/\b(at|to|of|on|and|the|a)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (c) => c.toUpperCase())
    .slice(0, 30);

/** One plan step → intervals.icu lines, or null if it's just advice. */
function stepLines(s: Step): string[] | null {
  // Repeats: "20 × 400 m, 200 m jog", "8–10 × 60–90 s uphill hard", "6 × 20 s strides"
  const rep = s.text.match(/^(\d+)(?:–(\d+))? × (\d+(?:\.\d+)?)(?:–(\d+(?:\.\d+)?))? ?(km|m|min|s)\b(.*)$/);
  if (rep) {
    const reps = Math.floor(mid(rep[1], rep[2]));
    const work = amount(mid(rep[3], rep[4]), rep[5]);
    const rest = rep[6];
    const strides = /stride/i.test(rest);
    const rec = rest.match(/(\d+(?:\.\d+)?) ?(km|m|min|s) jog/);
    const jogDown = /jog (back )?down/i.test(rest) && /^(m|km)$/.test(rep[5]);
    const recovery = rec ? amount(parseFloat(rec[1]), rec[2]) : jogDown ? work : strides ? "60s" : "90s";
    const workName = strides ? "Stride" : /uphill/i.test(rest) ? "Uphill" : /downhill/i.test(rest) ? "Downhill" : "Rep";
    const recName = /uphill/i.test(rest) ? "Jog down" : strides ? "Walk back" : "Jog";
    return ["", `${reps}x`, `- ${workName} ${work}${strides ? "" : target(s.pace)}`, `- ${recName} ${recovery}${strides || jogDown ? "" : target("recovery")}`, ""];
  }
  // Time: "15–20 min warm-up"
  const time = s.text.match(/^(\d+(?:\.\d+)?)(?:–(\d+(?:\.\d+)?))? ?min\b(.*)$/);
  if (time) {
    const name = label(time[3]);
    return [`- ${name ? `${name} ` : ""}${amount(mid(time[1], time[2]), "min")}${target(s.pace)}`];
  }
  // Distance: "9 km easy", "2–3 km cool-down", "42.2 km"
  const dist = s.text.match(/^(\d+(?:\.\d+)?)(?:–(\d+(?:\.\d+)?))? ?km\b(.*)$/);
  if (dist) {
    const name = label(dist[3]);
    return [`- ${name ? `${name} ` : ""}${r1(mid(dist[1], dist[2]))}km${target(s.pace)}`];
  }
  return null;
}

/** Whole workout → intervals.icu description. Advice lines go at the end as notes. */
export function toIntervalsText(day: Workout): string | null {
  if (day.km === 0) return null;
  const steps: string[] = [];
  const notes: string[] = [];
  for (const s of day.steps) {
    const lines = stepLines(s);
    if (lines) steps.push(...lines);
    else notes.push(s.text);
  }
  if (!steps.length) steps.push(`- ${r1(day.km)}km${target("easy")}`);
  const extra = [...day.extras, ...(day.note ? [day.note] : []), ...notes];
  return [MARK, "", ...steps, "", ...extra].join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

// ---------- API ----------

type IcuEvent = { id: number; external_id?: string | null; name?: string; description?: string; start_date_local?: string };

export async function icu(path: string, init: RequestInit = {}) {
  const key = process.env.INTERVALS_API_KEY;
  if (!key) throw new Error("INTERVALS_API_KEY is not set in Vercel.");
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Basic ${Buffer.from(`API_KEY:${key}`).toString("base64")}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; RunPlan/1.0)",
      ...init.headers,
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = (await res.text()).slice(0, 300);
    if (res.status === 401 || res.status === 403) throw new Error("intervals.icu rejected the API key. Check INTERVALS_API_KEY.");
    throw new Error(`intervals.icu error ${res.status}: ${body}`);
  }
  return res.status === 204 ? null : res.json();
}

export type SyncResult = { at: string; ok: boolean; message: string; created: number; updated: number; removed: number; unchanged: number };

export const lastSync = () => get<SyncResult>(SYNC_KEY);

/** Make intervals.icu's calendar match the plan for the next `days` days (from today). */
export async function syncToIntervals(plan: Week[], today: string, days = 14): Promise<SyncResult> {
  const end = addDays(today, days - 1);
  const result: SyncResult = { at: new Date().toISOString(), ok: true, message: "", created: 0, updated: 0, removed: 0, unchanged: 0 };
  try {
    const wanted = new Map<string, { category: string; type: string; start_date_local: string; name: string; description: string; external_id: string }>();
    for (const d of plan.flatMap((w) => w.days)) {
      if (d.date < today || d.date > end) continue;
      const description = toIntervalsText(d);
      if (!description) continue;
      const external_id = `runplan-${d.date}`;
      wanted.set(external_id, { category: "WORKOUT", type: "Run", start_date_local: `${d.date}T00:00:00`, name: d.title, description, external_id });
    }

    const existing = ((await icu(`/events?oldest=${today}&newest=${end}&category=WORKOUT`)) ?? []) as IcuEvent[];
    const ours = existing.filter((e) => e.external_id?.startsWith("runplan-") || e.description?.startsWith(MARK));

    const toDelete: IcuEvent[] = [];
    const keep = new Set<string>();
    for (const e of ours) {
      const id = e.external_id ?? `runplan-${e.start_date_local?.slice(0, 10)}`;
      const w = wanted.get(id);
      if (w && !keep.has(id) && w.name === e.name && w.description === e.description) keep.add(id);
      else toDelete.push(e);
    }
    // Changed workouts are deleted and re-created so Garmin gets the new version.
    if (toDelete.length) {
      await icu(`/events/bulk-delete`, { method: "PUT", body: JSON.stringify(toDelete.map((e) => ({ id: e.id }))) });
    }
    const toCreate = [...wanted.values()].filter((w) => !keep.has(w.external_id));
    if (toCreate.length) await icu(`/events/bulk`, { method: "POST", body: JSON.stringify(toCreate) });

    const replaced = toDelete.filter((e) => wanted.has(e.external_id ?? `runplan-${e.start_date_local?.slice(0, 10)}`)).length;
    result.updated = replaced;
    result.removed = toDelete.length - replaced;
    result.created = toCreate.length - replaced;
    result.unchanged = keep.size;
    result.message = `Synced ${wanted.size} workouts (${today} to ${end}).`;
  } catch (e) {
    result.ok = false;
    result.message = e instanceof Error ? e.message : String(e);
  }
  await set(SYNC_KEY, result);
  return result;
}
