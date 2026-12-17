import type { Conference } from "./candidates";

// The 2027 men's tournament is the first with 76 teams: an expanded Opening Round, then the 64.
export const STAGES = [
  { id: "season", label: "Regular Season", short: "Season", when: "Through Mar 8", blurb: "Every team chasing a bid." },
  { id: "conftourney", label: "Conference Tournaments", short: "Conf. Tourneys", when: "Mar 3–14", blurb: "Win your league and you're in. Selection Sunday sets the 76." },
  { id: "opening", label: "Opening Round", short: "Opening", when: "Mar 16–17", blurb: "Dayton and Wichita: twelve games to reach the 64." },
  { id: "first", label: "First Round", short: "Round of 64", when: "Mar 18–19", blurb: "Sixty-four teams, thirty-two games, no second chances." },
  { id: "second", label: "Second Round", short: "Round of 32", when: "Mar 20–21", blurb: "Survive the first weekend." },
  { id: "sweet16", label: "Sweet 16", short: "Sweet 16", when: "Mar 25–26", blurb: "Regionals in San Antonio, Los Angeles, Kansas City and New York." },
  { id: "elite8", label: "Elite Eight", short: "Elite Eight", when: "Mar 27–28", blurb: "Four regional titles, four tickets to Detroit." },
  { id: "finalfour", label: "Final Four", short: "Final Four", when: "Apr 3", blurb: "Ford Field, Detroit. Two semifinals." },
  { id: "title", label: "National Championship", short: "Title Game", when: "Apr 5, 2027", blurb: "Ford Field, Detroit. One champion." },
] as const;

export type StageId = (typeof STAGES)[number]["id"];

// Move this forward as the season progresses.
export const CURRENT_STAGE: StageId = "season";

export const stageIndex = (id: StageId) => STAGES.findIndex((s) => s.id === id);
export const stageLabel = (id: StageId) => STAGES[stageIndex(id)].label;

// The season calendar. Add dates as they're announced and fill in `result` once a game is decided.
// Events without a date show as "TBD".
export type RaceEvent = {
  id: string;
  title: string;
  stage: StageId;
  // ISO date (YYYY-MM-DD) or null when not announced yet.
  date: string | null;
  // Shown when date is null, e.g. "Mid-March".
  when?: string;
  place: string;
  conference?: Conference;
  // e.g. "Duke 74, Houston 70". Presence marks the event as decided.
  result?: string;
};

export const EVENTS: RaceEvent[] = [
  { id: "conf-finals", title: "Conference tournament finals", stage: "conftourney", date: null, when: "Mar 13–14", place: "Big 12, SEC, Big Ten, ACC and Big East title games" },
  { id: "selection-sunday", title: "Selection Sunday", stage: "conftourney", date: "2027-03-14", place: "The 76-team bracket is revealed" },
  { id: "opening-1", title: "Opening Round, day 1", stage: "opening", date: "2027-03-16", place: "Dayton, Ohio and Wichita, Kansas" },
  { id: "opening-2", title: "Opening Round, day 2", stage: "opening", date: "2027-03-17", place: "Dayton, Ohio and Wichita, Kansas" },
  { id: "first-1", title: "First Round, day 1", stage: "first", date: "2027-03-18", place: "Pittsburgh, Omaha, Fort Worth and Spokane" },
  { id: "first-2", title: "First Round, day 2", stage: "first", date: "2027-03-19", place: "Charlotte, Minneapolis, Louisville and Sacramento" },
  { id: "second-1", title: "Second Round, day 1", stage: "second", date: "2027-03-20", place: "Pittsburgh, Omaha, Fort Worth and Spokane" },
  { id: "second-2", title: "Second Round, day 2", stage: "second", date: "2027-03-21", place: "Charlotte, Minneapolis, Louisville and Sacramento" },
  { id: "sweet16-1", title: "Sweet 16, night 1", stage: "sweet16", date: "2027-03-25", place: "San Antonio and Los Angeles" },
  { id: "sweet16-2", title: "Sweet 16, night 2", stage: "sweet16", date: "2027-03-26", place: "Kansas City and New York" },
  { id: "elite8-1", title: "Elite Eight, day 1", stage: "elite8", date: "2027-03-27", place: "San Antonio and Los Angeles" },
  { id: "elite8-2", title: "Elite Eight, day 2", stage: "elite8", date: "2027-03-28", place: "Kansas City and New York" },
  { id: "final-four", title: "Final Four", stage: "finalfour", date: "2027-04-03", place: "Ford Field, Detroit, Michigan" },
  { id: "title-game", title: "National Championship", stage: "title", date: "2027-04-05", place: "Ford Field, Detroit, Michigan" },
];

// Events count as upcoming until the end of their day (US Eastern, roughly).
const endOfDay = (date: string) => Date.parse(`${date}T23:59:59-04:00`);

export const upcomingEvents = (now: number) =>
  EVENTS.filter((e) => !e.result && (e.date === null || endOfDay(e.date) >= now)).sort(
    (a, b) => (a.date ? Date.parse(a.date) : Infinity) - (b.date ? Date.parse(b.date) : Infinity),
  );

export const pastEvents = (now: number) =>
  EVENTS.filter((e) => e.result || (e.date !== null && endOfDay(e.date) < now)).sort(
    (a, b) => (b.date ? Date.parse(b.date) : 0) - (a.date ? Date.parse(a.date) : 0),
  );

// Next dated event, for countdowns.
export const nextDatedEvent = (now: number) => upcomingEvents(now).find((e) => e.date);
