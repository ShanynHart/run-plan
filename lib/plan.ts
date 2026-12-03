// The training plan: week-by-week from 30 Nov 2026 to Comrades (13 Jun 2027).
// Everything is generated from WEEK SPECS below, so to change the plan, edit a spec.

import { PACES, PLAN_START, type PaceKey } from "./profile";

export type Kind = "rest" | "strength" | "recovery" | "easy" | "track" | "threshold" | "hills" | "long" | "race";
export type Step = { text: string; pace?: PaceKey };
export type Workout = {
  date: string; // YYYY-MM-DD
  dow: number; // 0 = Mon
  title: string;
  kind: Kind;
  km: number;
  hard: boolean;
  steps: Step[];
  extras: string[]; // e.g. strength sessions
  note?: string;
};
export type Week = { start: string; index: number; phase: string; focus: string; km: number; down: boolean; days: Workout[] };
export type Branch = "comrades" | "capetown";

export const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// ---------- dates ----------

export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// ---------- building blocks ----------

type DayDef = Omit<Workout, "date" | "dow" | "extras"> & { extras?: string[] };

const STRENGTH_A = "Strength A: heavy lower body";
const STRENGTH_B = "Strength B: upper body & core";

const rest = (note = "Rest. Walk, stretch, sleep."): DayDef => ({ title: "Rest", kind: "rest", km: 0, hard: false, steps: [{ text: note }] });

const easy = (km: number, strides = false): DayDef => ({
  title: strides ? `Easy ${km} km + strides` : `Easy ${km} km`,
  kind: "easy",
  km,
  hard: false,
  steps: [
    { text: `${km} km easy`, pace: "easy" },
    ...(strides ? [{ text: "6 × 20 s strides: quick and relaxed, full recovery between" }] : []),
  ],
});

const recovery = (km: number): DayDef => ({
  title: `Recovery ${km} km`,
  kind: "recovery",
  km,
  hard: false,
  steps: [{ text: `${km} km very easy`, pace: "recovery" }],
});

const longEasy = (km: number, extra?: string): DayDef => ({
  title: `Long run ${km} km`,
  kind: "long",
  km,
  hard: false,
  steps: [{ text: `${km} km easy`, pace: "long" }, ...(extra ? [{ text: extra }] : []), { text: "Practise fuelling: a gel or chews every 30–40 min" }],
});

const longPace = (km: number, fastKm: number, pace: PaceKey = "mp"): DayDef => ({
  title: `Long run ${km} km with ${fastKm} km at ${PACES[pace].label.toLowerCase()}`,
  kind: "long",
  km,
  hard: true,
  steps: [
    { text: `${km - fastKm - 2} km easy`, pace: "long" },
    { text: `${fastKm} km at ${PACES[pace].label.toLowerCase()}`, pace },
    { text: "2 km easy to finish", pace: "easy" },
    { text: "Fuel as on race day: ~60 g carbs/hour" },
  ],
  note: "This is the session that fixes the km 37 slowdown. Make it count: ease off on Friday's hills.",
});

const longHilly = (km: number, route: string): DayDef => ({
  title: `Hilly long run ${km} km`,
  kind: "long",
  km,
  hard: true,
  steps: [
    { text: `${km} km easy effort on ${route}`, pace: "long" },
    { text: "Run the climbs by effort, walk the steepest bits if you would in the race" },
    { text: "Fuel ~60 g carbs/hour, practise what you'll use at Two Oceans" },
  ],
});

const TRACK_SESSIONS: { name: string; steps: Step[] }[] = [
  { name: "20 × 400 m", steps: [{ text: "20 × 400 m, 200 m jog recovery", pace: "interval" }] },
  { name: "6 × 800 m", steps: [{ text: "6 × 800 m, 400 m jog recovery", pace: "interval" }] },
  { name: "5 × 1 km", steps: [{ text: "5 × 1 km, 2 min jog recovery (aim 4:10–4:20)", pace: "interval" }] },
  { name: "8 × 600 m", steps: [{ text: "8 × 600 m, 300 m jog recovery", pace: "interval" }] },
  { name: "12 × 400 m", steps: [{ text: "12 × 400 m, 200 m jog recovery", pace: "interval" }] },
  { name: "4 × 1.2 km", steps: [{ text: "4 × 1200 m, 400 m jog recovery", pace: "interval" }] },
];
const THRESHOLD_SESSIONS: { name: string; steps: Step[] }[] = [
  { name: "3 × 10 min threshold", steps: [{ text: "3 × 10 min at threshold, 2 min jog", pace: "threshold" }] },
  { name: "4 × 2 km threshold", steps: [{ text: "4 × 2 km at threshold, 90 s jog", pace: "threshold" }] },
  { name: "2 × 15 min threshold", steps: [{ text: "2 × 15 min at threshold, 3 min jog", pace: "threshold" }] },
  { name: "5 × 1.6 km threshold", steps: [{ text: "5 × 1600 m at threshold, 400 m jog", pace: "threshold" }] },
];

type WedType = "track" | "threshold" | "light" | "easy";
function wednesday(type: WedType, i: number): DayDef {
  const wrap = (name: string, main: Step[], km: number): DayDef => ({
    title: `MAC track: ${name}`,
    kind: type === "threshold" ? "threshold" : "track",
    km,
    hard: true,
    steps: [{ text: "3 km warm-up + drills", pace: "easy" }, ...main, { text: "2–3 km cool-down", pace: "recovery" }],
    note: "If MAC sets a different session, do theirs at the same effort. Nothing else hard today.",
  });
  if (type === "track") {
    const s = TRACK_SESSIONS[i % TRACK_SESSIONS.length];
    return wrap(s.name, s.steps, 12);
  }
  if (type === "threshold") {
    const s = THRESHOLD_SESSIONS[i % THRESHOLD_SESSIONS.length];
    return wrap(s.name, s.steps, 12);
  }
  if (type === "light")
    return { ...wrap("6 × 400 m relaxed", [{ text: "6 × 400 m relaxed and smooth, 200 m jog", pace: "interval" }], 8), hard: false, note: "Sharpening only. Finish feeling you could do lots more." };
  return easy(8, true);
}

type FriType = "hills" | "controlled" | "downhill" | "easy";
function friday(type: FriType): DayDef {
  if (type === "easy") return easy(8);
  if (type === "downhill")
    return {
      title: "MAC hills + downhill practice",
      kind: "hills",
      km: 12,
      hard: true,
      steps: [
        { text: "3 km warm-up", pace: "easy" },
        { text: "6 × 90 s uphill strong, jog down", pace: "hills" },
        { text: "4–6 × 2–3 min downhill at steady pace: quick light steps, don't brake", pace: "steady" },
        { text: "2 km cool-down", pace: "recovery" },
      ],
      note: "Comrades is a down run. Downhill practice now saves your quads in June.",
    };
  const controlled = type === "controlled";
  return {
    title: controlled ? "MAC hills (controlled)" : "MAC hills",
    kind: "hills",
    km: 9,
    hard: true,
    steps: [
      { text: "3 km warm-up", pace: "easy" },
      { text: controlled ? "6–8 × 60–90 s uphill: strong, not all-out" : "8–10 × 60–90 s uphill hard, jog back down", pace: "hills" },
      { text: "2 km cool-down", pace: "recovery" },
    ],
    note: controlled ? "Key long run on Sunday: keep something in the tank today." : undefined,
  };
}

// ---------- week specs ----------

type Spec = {
  start: string;
  phase: string;
  focus: string;
  km: number;
  long: DayDef;
  sat?: DayDef; // fixed Saturday (back-to-back weekends)
  wed?: WedType;
  fri?: FriType;
  strength?: "full" | "light" | "none";
  monKm?: number; // easy run on Monday as well as strength
  down?: boolean;
  custom?: DayDef[]; // fully custom week (race weeks), Mon..Sun
};

const race = (title: string, km: number, pace: PaceKey, steps: string[]): DayDef => ({
  title,
  kind: "race",
  km,
  hard: true,
  steps: [{ text: `${km} km`, pace }, ...steps.map((text) => ({ text }))],
});

const recoveryWeek = (start: string, focus: string): Spec => ({
  start,
  phase: "Recovery",
  focus,
  km: 31,
  down: true,
  long: easy(12),
  custom: [
    rest("Rest. Short walk, legs up."),
    rest("Rest or a 20–30 min walk."),
    recovery(5),
    { ...easy(6), extras: ["Strength: light mobility and core only"] },
    rest(),
    easy(8),
    easy(12),
  ],
});

const COMMON: Spec[] = [
  { start: "2026-11-30", phase: "Base", focus: "Step up to 70 km. Extra km are slow km.", km: 70, long: longEasy(23), wed: "track" },
  { start: "2026-12-07", phase: "Base", focus: "Hold ~70 km. Easy days genuinely easy.", km: 72, long: longEasy(26), wed: "track" },
  { start: "2026-12-14", phase: "Base", focus: "Biggest base week before Christmas.", km: 75, long: longEasy(28, "Last 3 km at steady pace if feeling good"), wed: "threshold" },
  { start: "2026-12-21", phase: "Down week", focus: "Christmas down week. Enjoy it, no catching up.", km: 50, down: true, long: longEasy(20), wed: "easy", fri: "easy", strength: "light" },
  { start: "2026-12-28", phase: "Build", focus: "Marathon-pace work starts on long runs.", km: 74, long: longPace(26, 6), wed: "track", fri: "controlled" },
  { start: "2027-01-04", phase: "Build", focus: "Threshold + marathon pace. Two hard days only.", km: 78, long: longPace(28, 8), wed: "threshold", fri: "controlled" },
  { start: "2027-01-11", phase: "Build", focus: "80 km week. Eat properly after the long run.", km: 80, long: longPace(30, 10), wed: "track", fri: "controlled" },
  { start: "2027-01-18", phase: "Down week", focus: "Absorb the work.", km: 62, down: true, long: longEasy(22), wed: "threshold", fri: "hills", strength: "light" },
  { start: "2027-01-25", phase: "Build", focus: "Peak marathon-pace long run.", km: 82, long: longPace(32, 12), wed: "track", fri: "controlled" },
  { start: "2027-02-01", phase: "Build", focus: "Hills for Two Oceans: Constantia Nek.", km: 84, long: longHilly(32, "a route over Constantia Nek"), wed: "threshold", fri: "hills" },
  { start: "2027-02-08", phase: "Build", focus: "Chapman's Peak long run.", km: 76, long: longHilly(28, "Chapman's Peak"), wed: "track", fri: "controlled" },
  {
    start: "2027-02-15",
    phase: "Peninsula",
    focus: "Pacing your friend to sub-4 on Sunday. Fresh legs, light week.",
    km: 72,
    long: longEasy(42),
    custom: [
      { ...rest("Rest day."), title: "Strength A (light)", kind: "strength", extras: ["Strength A, light: 2 sets, nothing heavy"] },
      easy(10, true),
      wednesday("light", 0),
      { ...easy(8), extras: ["Strength B, light"] },
      easy(6),
      { ...easy(5), title: "Shakeout 5 km", steps: [{ text: "5 km very easy", pace: "recovery" }, { text: "Lay out gels for you and your friend" }] },
      race("Peninsula Marathon: pacing sub-4", 42.2, "pacer", [
        "Even splits of 5:35–5:40/km, bank at most 1–2 minutes",
        "Carry extra gels for your friend",
        "Practise your own Two Oceans fuelling",
      ]),
    ],
  },
  { start: "2027-02-22", phase: "Build", focus: "Easy-ish week after the marathon.", km: 62, down: true, long: longEasy(24), wed: "easy", fri: "hills", strength: "light" },
  { start: "2027-03-01", phase: "Peak", focus: "Big Two Oceans block, part 1.", km: 88, monKm: 8, long: longHilly(36, "a hilly route with Chapman's Peak"), sat: easy(12), wed: "threshold", fri: "controlled" },
  { start: "2027-03-08", phase: "Peak", focus: "Your biggest run: 40 km.", km: 90, monKm: 8, long: longEasy(40, "Finish on tired legs at easy effort. Walk breaks are fine."), sat: easy(10), wed: "track", fri: "controlled" },
  { start: "2027-03-15", phase: "Down week", focus: "Comrades substitutions open 16 March. Ease off.", km: 70, down: true, long: longEasy(24), wed: "threshold", fri: "hills", strength: "light" },
  {
    start: "2027-03-22",
    phase: "Taper",
    focus: "Taper for Two Oceans. Subs close 30 March: set your Comrades answer in Settings.",
    km: 58,
    long: { ...longPace(21, 8, "twoOceans"), hard: false, note: undefined },
    wed: "threshold",
    fri: "easy",
    strength: "light",
  },
  {
    start: "2027-03-29",
    phase: "Two Oceans",
    focus: "Race week. Sleep, carbs, nothing new.",
    km: 80,
    long: longEasy(56),
    custom: [
      rest(),
      { ...easy(8), title: "Easy 8 km with 3 × 1 km", steps: [{ text: "3 km easy", pace: "easy" }, { text: "3 × 1 km at marathon pace, 2 min jog", pace: "mp" }, { text: "2 km easy", pace: "easy" }] },
      easy(6, true),
      { ...easy(6), extras: ["Strength: mobility only"] },
      rest("Rest. Start carb-loading: 8–10 g carbs per kg today and Saturday."),
      { ...easy(4), title: "Shakeout 4 km", steps: [{ text: "4 km very easy + 3 strides", pace: "recovery" }] },
      race("Two Oceans 56 km", 56, "twoOceans", [
        "With Comrades: controlled, finish feeling you had more",
        "Without Comrades: race it, aim ~5:05–5:15",
        "Be patient until Constantia Nek; that's where people blow up",
        "~60 g carbs/hour from the start",
      ]),
    ],
  },
  recoveryWeek("2027-04-05", "Recover from Two Oceans. Easy running only."),
  { start: "2027-04-12", phase: "Rebuild", focus: "Back to normal, gently.", km: 55, down: true, long: longEasy(25), wed: "light", fri: "easy", strength: "light" },
];

const COMRADES_WEEKS: Spec[] = [
  { start: "2027-04-19", phase: "Comrades", focus: "Back-to-back weekend: time on feet.", km: 82, long: longEasy(22), sat: longEasy(30), wed: "threshold", fri: "downhill" },
  { start: "2027-04-26", phase: "Comrades", focus: "Long and downhill.", km: 92, monKm: 8, long: longEasy(42, "Include long downhills; run them relaxed"), wed: "track", fri: "downhill" },
  { start: "2027-05-03", phase: "Comrades", focus: "Peak back-to-back: 35 + 25.", km: 100, monKm: 8, long: longEasy(25), sat: longEasy(35), wed: "threshold", fri: "downhill" },
  { start: "2027-05-10", phase: "Down week", focus: "Absorb the peak.", km: 75, down: true, long: longEasy(30), wed: "threshold", fri: "hills", strength: "light" },
  {
    start: "2027-05-17",
    phase: "Comrades",
    focus: "Cape Town Marathon as your last big long run. Controlled.",
    km: 85,
    long: race("Cape Town Marathon (controlled)", 42.2, "ctControlled", ["Don't race it. Comrades is in three weeks.", "Fuel like Comrades: ~60 g carbs/hour"]),
    wed: "light",
    fri: "easy",
    strength: "light",
  },
  { start: "2027-05-24", phase: "Taper", focus: "Taper 1: volume down, keep a little sharpness.", km: 60, long: longEasy(21), wed: "threshold", fri: "easy", strength: "light" },
  { start: "2027-05-31", phase: "Taper", focus: "Taper 2: fresh legs.", km: 45, down: true, long: longEasy(15), wed: "light", fri: "easy", strength: "none" },
  {
    start: "2027-06-07",
    phase: "Comrades",
    focus: "Comrades week. Trust the training.",
    km: 112,
    long: longEasy(89),
    custom: [
      rest(),
      { ...easy(8), title: "Easy 8 km with 3 × 1 km", steps: [{ text: "3 km easy", pace: "easy" }, { text: "3 × 1 km at marathon pace, 2 min jog", pace: "mp" }, { text: "2 km easy", pace: "easy" }] },
      easy(6, true),
      easy(5),
      rest("Rest. Travel. Carb-load from today."),
      { ...easy(4), title: "Shakeout 4 km", steps: [{ text: "4 km very easy", pace: "recovery" }] },
      race("Comrades (down run)", 89, "comrades", [
        "Start slower than feels right: the first half is the uphill part",
        "Walk the big climbs from the start",
        "Eat and drink from the first hour, don't wait for hunger",
        "Save your quads for Field's Hill and Cowies",
      ]),
    ],
  },
];

const CAPETOWN_WEEKS: Spec[] = [
  { start: "2027-04-19", phase: "Marathon", focus: "Switch to 3:20 marathon work.", km: 70, long: longPace(28, 10, "mp320"), wed: "track", fri: "controlled" },
  { start: "2027-04-26", phase: "Marathon", focus: "Longer at 3:20 pace.", km: 75, long: longPace(30, 14, "mp320"), wed: "threshold", fri: "controlled" },
  { start: "2027-05-03", phase: "Marathon", focus: "Peak: 16 km at 3:20 pace.", km: 75, long: longPace(32, 16, "mp320"), wed: "track", fri: "controlled" },
  { start: "2027-05-10", phase: "Taper", focus: "Taper. Keep the pace, drop the volume.", km: 58, long: longPace(24, 10, "mp320"), wed: "threshold", fri: "easy", strength: "light" },
  {
    start: "2027-05-17",
    phase: "Cape Town",
    focus: "Race week: go for 3:20.",
    km: 75,
    long: longEasy(42),
    custom: [
      { ...rest("Rest day."), title: "Strength A (light)", kind: "strength", extras: ["Strength A, light: 2 sets"] },
      { ...easy(10), title: "Easy 10 km with 4 × 1 km", steps: [{ text: "4 km easy", pace: "easy" }, { text: "4 × 1 km at 3:20 pace, 90 s jog", pace: "mp320" }, { text: "2 km easy", pace: "easy" }] },
      wednesday("light", 0),
      easy(7),
      rest("Rest. Carb-load today and Saturday."),
      { ...easy(5), title: "Shakeout 5 km", steps: [{ text: "5 km very easy + 3 strides", pace: "recovery" }] },
      race("Cape Town Marathon: 3:20 attempt", 42.2, "mp320", [
        "4:44/km average. First 5 km no faster than 4:46",
        "Gel every 30–35 min",
        "Think 'even' to 32 km, then race",
      ]),
    ],
  },
  recoveryWeek("2027-05-24", "Recover. Then plan the spring 3:20 or Comrades 2028."),
];

// ---------- one-off changes ----------
// Sessions that differ from the generated plan on a specific date (e.g. what MAC actually set).

const OVERRIDES: Record<string, DayDef> = {
  "2026-12-04": {
    title: "MAC hills: 10 × 300 m",
    kind: "hills",
    km: 11,
    hard: true,
    steps: [
      { text: "15–20 min warm-up", pace: "easy" },
      { text: "10 × 300 m uphill hard, easy jog down", pace: "hills" },
      { text: "2 km cool-down", pace: "recovery" },
    ],
    note: "Hard up by effort, easy jog down. Sunday's long run matters more than the last rep.",
  },
};

// ---------- generation ----------

const round = (n: number) => Math.max(0, Math.round(n));

function buildWeek(spec: Spec, index: number): Week {
  let defs: DayDef[];
  if (spec.custom) {
    defs = spec.custom;
  } else {
    const strength = spec.strength ?? "full";
    const wed = wednesday(spec.wed ?? "track", index);
    const fri = friday(spec.fri ?? "hills");
    const sat = spec.sat;
    const mon: DayDef = spec.monKm
      ? { ...recovery(spec.monKm), title: `Recovery ${spec.monKm} km + Strength A` }
      : { ...rest("Rest from running."), title: strength === "none" ? "Rest" : "Strength A", kind: strength === "none" ? "rest" : "strength" };

    const fixed = wed.km + fri.km + spec.long.km + (sat?.km ?? 0) + (spec.monKm ?? 0);
    const flexible = Math.max(0, spec.km - fixed);
    const weights = sat ? [0.5, 0.5] : [0.36, 0.36, 0.28];
    const [tueKm, thuKm, satKm] = weights.map((w) => Math.min(16, round(flexible * w)));

    defs = [mon, easy(Math.max(tueKm, 6), true), wed, easy(Math.max(thuKm, 6)), fri, sat ?? easy(Math.max(satKm ?? 6, 5)), spec.long];

    const strengthNote = (s: string) => (strength === "light" ? `${s} (light: 2 sets, nothing heavy)` : s);
    if (strength !== "none") {
      defs[0] = { ...defs[0], extras: [...(defs[0].extras ?? []), strengthNote(STRENGTH_A)] };
      defs[3] = { ...defs[3], extras: [...(defs[3].extras ?? []), strengthNote(STRENGTH_B)] };
    }
  }

  defs = defs.map((d, i) => {
    const o = OVERRIDES[addDays(spec.start, i)];
    return o ? { ...o, extras: o.extras ?? d.extras } : d;
  });

  const days: Workout[] = defs.map((d, i) => ({
    ...d,
    km: Math.round(d.km * 10) / 10,
    date: addDays(spec.start, i),
    dow: i,
    extras: d.extras ?? [],
  }));
  return {
    start: spec.start,
    index,
    phase: spec.phase,
    focus: spec.focus,
    down: !!spec.down,
    km: Math.round(days.reduce((s, d) => s + d.km, 0)),
    days,
  };
}

export function buildPlan(branch: Branch): Week[] {
  const specs = [...COMMON, ...(branch === "comrades" ? COMRADES_WEEKS : CAPETOWN_WEEKS)];
  return specs.map(buildWeek);
}

export function findDay(plan: Week[], date: string): { week: Week; day: Workout } | null {
  for (const week of plan) {
    const day = week.days.find((d) => d.date === date);
    if (day) return { week, day };
  }
  return null;
}

export const planStart = PLAN_START;

export const STRENGTH_DETAIL: Record<string, string[]> = {
  [STRENGTH_A]: [
    "Back squat or goblet squat 4 × 6",
    "Romanian deadlift 3 × 8",
    "Walking lunges 3 × 10 each leg",
    "Single-leg calf raises 3 × 15 each leg",
    "Plank 3 × 45 s",
    "Add weight when every set feels like 2 reps left in the tank",
  ],
  [STRENGTH_B]: [
    "Lat pulldown or assisted pull-ups 4 × 8",
    "Dumbbell row 3 × 10 each arm",
    "Dumbbell shoulder press 3 × 8",
    "Push-ups 3 × max",
    "Dead bug 3 × 10, side plank 3 × 30 s each side",
    "F45 is fine instead, but it won't build much muscle",
  ],
};
