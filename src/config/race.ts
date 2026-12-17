// The race for the #1 AI model. The scoreboard is the Text Arena leaderboard (arena.ai, overall,
// style control off), which Polymarket checks at noon ET on the 15th and the last day of every
// month. The big checks are the two year ends.
export const STAGES = [
  { id: "crown26", label: "The 2026 Crown", short: "2026 Crown", when: "Dec 31, 2026", blurb: "Whoever holds #1 at noon ET on New Year's Eve takes 2026." },
  { id: "q1", label: "Q1 2027", short: "Q1", when: "Jan–Mar", blurb: "Six checkpoints: the 15th and the last day of every month." },
  { id: "q2", label: "Q2 2027", short: "Q2", when: "Apr–Jun", blurb: "Spring launch season. Six checkpoints." },
  { id: "q3", label: "Q3 2027", short: "Q3", when: "Jul–Sep", blurb: "Summer releases. Six checkpoints." },
  { id: "q4", label: "Q4 2027", short: "Q4", when: "Oct–Dec", blurb: "The final stretch. Five checkpoints before the crown." },
  { id: "crown27", label: "The 2027 Crown", short: "2027 Crown", when: "Dec 31, 2027", blurb: "The big one: #1 at noon ET on Dec 31, 2027." },
] as const;

export type StageId = (typeof STAGES)[number]["id"];

// Move this forward as the year goes on.
export const CURRENT_STAGE: StageId = "crown26";

export const stageIndex = (id: StageId) => STAGES.findIndex((s) => s.id === id);
export const stageLabel = (id: StageId) => STAGES[stageIndex(id)].label;

// The checkpoint calendar. Fill in `result` with the lab that held #1 once a check is decided
// (e.g. "Google #1"). Events without a date show as "TBD".
export type RaceEvent = {
  id: string;
  title: string;
  stage: StageId;
  // ISO date (YYYY-MM-DD) or null when not announced yet.
  date: string | null;
  // Shown when date is null, e.g. "May".
  when?: string;
  place: string;
  conference?: "USA" | "CHINA";
  // e.g. "Google #1". Presence marks the checkpoint as decided.
  result?: string;
};

export const EVENTS: RaceEvent[] = [
  { id: "check-2026-12-31", title: "The 2026 crown", stage: "crown26", date: "2026-12-31", place: "Text Arena #1 at noon ET decides 2026" },
  { id: "check-2027-01-15", title: "Mid-January check", stage: "q1", date: "2027-01-15", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-01-31", title: "January close", stage: "q1", date: "2027-01-31", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-02-15", title: "Mid-February check", stage: "q1", date: "2027-02-15", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-02-28", title: "February close", stage: "q1", date: "2027-02-28", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-03-15", title: "Mid-March check", stage: "q1", date: "2027-03-15", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-03-31", title: "March close", stage: "q1", date: "2027-03-31", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-04-15", title: "Mid-April check", stage: "q2", date: "2027-04-15", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-04-30", title: "April close", stage: "q2", date: "2027-04-30", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-05-15", title: "Mid-May check", stage: "q2", date: "2027-05-15", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-05-31", title: "May close", stage: "q2", date: "2027-05-31", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-06-15", title: "Mid-June check", stage: "q2", date: "2027-06-15", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-06-30", title: "June close", stage: "q2", date: "2027-06-30", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-07-15", title: "Mid-July check", stage: "q3", date: "2027-07-15", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-07-31", title: "July close", stage: "q3", date: "2027-07-31", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-08-15", title: "Mid-August check", stage: "q3", date: "2027-08-15", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-08-31", title: "August close", stage: "q3", date: "2027-08-31", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-09-15", title: "Mid-September check", stage: "q3", date: "2027-09-15", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-09-30", title: "September close", stage: "q3", date: "2027-09-30", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-10-15", title: "Mid-October check", stage: "q4", date: "2027-10-15", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-10-31", title: "October close", stage: "q4", date: "2027-10-31", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-11-15", title: "Mid-November check", stage: "q4", date: "2027-11-15", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-11-30", title: "November close", stage: "q4", date: "2027-11-30", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-12-15", title: "Mid-December check", stage: "q4", date: "2027-12-15", place: "Text Arena leaderboard · noon ET" },
  { id: "check-2027-12-31", title: "The 2027 crown", stage: "crown27", date: "2027-12-31", place: "Text Arena #1 at noon ET decides 2027" },
];

// US Eastern offset on a date: daylight time from Mar 14 to Nov 7, 2027 (and Mar 8–Nov 1, 2026).
const et = (date: string) => ((date >= "2027-03-14" && date < "2027-11-07") || (date >= "2026-03-08" && date < "2026-11-01") ? "-04:00" : "-05:00");

// Checkpoints count as upcoming until the end of their day (US Eastern).
const endOfDay = (date: string) => Date.parse(`${date}T23:59:59${et(date)}`);

export const upcomingEvents = (now: number) =>
  EVENTS.filter((e) => !e.result && (e.date === null || endOfDay(e.date) >= now)).sort(
    (a, b) => (a.date ? Date.parse(a.date) : Infinity) - (b.date ? Date.parse(b.date) : Infinity),
  );

export const pastEvents = (now: number) =>
  EVENTS.filter((e) => e.result || (e.date !== null && endOfDay(e.date) < now)).sort(
    (a, b) => (b.date ? Date.parse(b.date) : 0) - (a.date ? Date.parse(a.date) : 0),
  );

// Next dated checkpoint, for countdowns.
export const nextDatedEvent = (now: number) => upcomingEvents(now).find((e) => e.date);

// A checkpoint's moment: noon US Eastern on its date.
export const checkTime = (date: string) => Date.parse(`${date}T12:00:00${et(date)}`);
