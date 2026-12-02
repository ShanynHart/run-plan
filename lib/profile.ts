// Your races and training paces. Edit here and redeploy.

export const RACES = [
  { key: "peninsula", name: "Peninsula Marathon", date: "2027-02-21", role: "Pacing a friend to sub-4:00" },
  { key: "twooceans", name: "Two Oceans 56 km", date: "2027-04-04", role: "Comrades stepping stone, or race it (~5:05–5:15) without Comrades" },
  { key: "capetown", name: "Cape Town Marathon", date: "2027-05-23", role: "Controlled long run with Comrades; race for 3:20 without" },
  { key: "comrades", name: "Comrades", date: "2027-06-13", role: "Down run. Substitution window 16–30 March" },
] as const;

// Target paces in min:sec per km. Based on a 3:39 marathon and 1:42 half,
// building towards 3:20 marathon fitness.
export const PACES = {
  recovery: { label: "Recovery", range: "6:20–6:45", note: "Very easy. Slower is fine." },
  easy: { label: "Easy", range: "5:50–6:20", note: "Chatty. Most of your running." },
  long: { label: "Long run", range: "5:45–6:15", note: "Easy effort, practise fuelling ~60 g carbs/hour." },
  steady: { label: "Steady", range: "5:20–5:35", note: "Comfortable but focused." },
  mp: { label: "Marathon pace", range: "4:55–5:00", note: "Goal pace this winter." },
  mp320: { label: "3:20 pace", range: "4:42–4:46", note: "Cape Town race pace (only without Comrades)." },
  threshold: { label: "Threshold", range: "4:35–4:45", note: "Comfortably hard. You could say a few words." },
  interval: { label: "Intervals", range: "4:05–4:15", note: "400 m in ~1:38–1:42, 800 m in ~3:16–3:24." },
  hills: { label: "Hill reps", range: "effort", note: "Hard up by effort, not pace. Jog down easy." },
  pacer: { label: "Pacing sub-4", range: "5:35–5:40", note: "Even splits for your friend." },
  twoOceans: { label: "Two Oceans", range: "5:30–5:45", note: "Controlled. Walk the steep bits if needed." },
  ctControlled: { label: "Controlled marathon", range: "5:15–5:30", note: "A long run with a medal, not a race." },
  comrades: { label: "Comrades", range: "6:00–6:30", note: "Start slow, walk the big climbs, save the quads for the downs." },
} as const;

export type PaceKey = keyof typeof PACES;

export const PLAN_START = "2026-11-30";
