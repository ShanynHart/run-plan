import { get, set } from "./store";
import { buildPlan, type Branch, type Week, type Workout } from "./plan";
import { isConnected, isRun, nowSAST, recentActivities, type Activity } from "./strava";
import { PLAN_START } from "./profile";

export type Settings = { branch: Branch; comradesStatus: "hoping" | "in" | "out" };
const SETTINGS_KEY = "settings";
const DEFAULT_SETTINGS: Settings = { branch: "comrades", comradesStatus: "hoping" };

export const getSettings = async () => ({ ...DEFAULT_SETTINGS, ...((await get<Partial<Settings>>(SETTINGS_KEY)) ?? {}) });
export const saveSettings = (s: Settings) => set(SETTINGS_KEY, s);

export const todayIso = () => nowSAST().toISOString().slice(0, 10);

export type DayStatus = "done" | "partial" | "missed" | "today" | "upcoming" | "rest" | "extra";
export type DayProgress = { day: Workout; acts: Activity[]; runKm: number; status: DayStatus };

export function dayStatus(day: Workout, acts: Activity[], today: string): { runKm: number; status: DayStatus } {
  const runKm = acts.filter(isRun).reduce((s, a) => s + a.distance / 1000, 0);
  if (day.km === 0) return { runKm, status: runKm > 0 ? "extra" : day.date === today ? "today" : "rest" };
  if (runKm >= day.km * 0.8) return { runKm, status: "done" };
  if (runKm > 0) return { runKm, status: day.date === today ? "today" : "partial" };
  if (day.date < today) return { runKm, status: "missed" };
  return { runKm, status: day.date === today ? "today" : "upcoming" };
}

/** Everything the screens need: plan, settings, Strava activities grouped by local date. */
export async function loadProgress() {
  const settings = await getSettings();
  const plan = buildPlan(settings.branch);
  const today = todayIso();
  const connected = await isConnected();
  let acts: Activity[] = [];
  let stravaError: string | null = null;
  if (connected) {
    const days = Math.min(400, Math.ceil((Date.parse(today) - Date.parse(PLAN_START)) / 86400_000) + 14);
    try {
      acts = await recentActivities(Math.max(days, 56));
    } catch (e) {
      stravaError = e instanceof Error ? e.message : String(e);
    }
  }
  const byDate = new Map<string, Activity[]>();
  for (const a of acts) {
    const d = a.start_date_local.slice(0, 10);
    byDate.set(d, [...(byDate.get(d) ?? []), a]);
  }
  const progressOf = (day: Workout): DayProgress => {
    const dayActs = byDate.get(day.date) ?? [];
    const st = dayStatus(day, dayActs, today);
    // Without Strava we can't know what was run, so never show "missed".
    if (!connected && st.status === "missed") st.status = "upcoming";
    return { day, acts: dayActs, ...st };
  };
  const weekActualKm = (w: Week) =>
    w.days.reduce((s, d) => s + (byDate.get(d.date) ?? []).filter(isRun).reduce((x, a) => x + a.distance / 1000, 0), 0);
  return { settings, plan, today, connected, stravaError, acts, byDate, progressOf, weekActualKm };
}
