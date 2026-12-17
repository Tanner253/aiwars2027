import { stageLabel, type StageId } from "./race";

// The five conferences with a coin. Teams outside them (OTHER_TEAMS only) count as "OTHER".
export type Conference = "BIG12" | "SEC" | "BIGTEN" | "ACC" | "BIGEAST";
export type Region = "East" | "West" | "South" | "Midwest";

// running: still alive. out: eliminated (set outAt to the round they lost). nominee: finalist (won
// a Final Four game). winner: national champion.
export type Status = "running" | "out" | "nominee" | "winner";

export type Team = {
  id: string;
  // Full team name, exactly as the coin is named on pump.fun.
  name: string;
  // The school, as fans say it ("Duke"): shown wherever space is short.
  school: string;
  nickname: string;
  // Short scoreboard code, shown on the team badge.
  abbr: string;
  ticker: string;
  conference: Conference;
  // pump.fun contract address; leave "" until the coin is live.
  mint: string;
  status: Status;
  outAt?: StageId;
  // Date they were eliminated (ISO, e.g. "2027-03-20"), shown in the calendar.
  outDate?: string;
  // Filled in on Selection Sunday (Mar 14, 2027) for teams in the field.
  seed?: number;
  region?: Region;
  // Market id on Polymarket's "2027 Men's College Basketball National Champion" event, for live odds.
  polymarketId?: string;
  // Team colors for cards and badges: fill, stripe, and readable text on the fill.
  color: string;
  stripe: string;
  on: string;
};

// color = conference fill; on = readable text color on that fill; text = the conference's colour as
// text on the dark page. Our own palette, not the leagues' branding.
export const CONFERENCES: Record<Conference, { name: string; short: string; color: string; on: string; text: string }> = {
  BIG12: { name: "Big 12 Conference", short: "Big 12", color: "var(--color-big12)", on: "var(--color-snow)", text: "var(--color-big12-hi)" },
  SEC: { name: "Southeastern Conference", short: "SEC", color: "var(--color-sec)", on: "var(--color-night)", text: "var(--color-sec-hi)" },
  BIGTEN: { name: "Big Ten Conference", short: "Big Ten", color: "var(--color-bigten)", on: "var(--color-snow)", text: "var(--color-bigten-hi)" },
  ACC: { name: "Atlantic Coast Conference", short: "ACC", color: "var(--color-acc)", on: "var(--color-night)", text: "var(--color-acc-hi)" },
  BIGEAST: { name: "Big East Conference", short: "Big East", color: "var(--color-bigeast)", on: "var(--color-snow)", text: "var(--color-bigeast-hi)" },
};

// Display order: the conferences side by side, everywhere they appear.
export const CONFERENCE_ORDER: Conference[] = ["BIG12", "SEC", "BIGTEN", "ACC", "BIGEAST"];

const CHALK = "#f6f3ec";
const INK = "#070b14";

// Roster: the 16 teams with the best odds on Polymarket's 2027 men's title market (Dec 14, 2026),
// ordered by those odds. Add a line here to launch another team later.
export const TEAMS: Team[] = [
  { id: "illinois", name: "Illinois Fighting Illini", school: "Illinois", nickname: "Fighting Illini", abbr: "ILL", ticker: "ILLINOIS", conference: "BIGTEN", mint: "", status: "running", polymarketId: "3958293", color: "#e84a27", stripe: "#13294b", on: INK },
  { id: "houston", name: "Houston Cougars", school: "Houston", nickname: "Cougars", abbr: "HOU", ticker: "HOUSTON", conference: "BIG12", mint: "", status: "running", polymarketId: "3958302", color: "#c8102e", stripe: "#f6f3ec", on: CHALK },
  { id: "duke", name: "Duke Blue Devils", school: "Duke", nickname: "Blue Devils", abbr: "DUKE", ticker: "DUKE", conference: "ACC", mint: "", status: "running", polymarketId: "3958292", color: "#00539b", stripe: "#f6f3ec", on: CHALK },
  { id: "florida", name: "Florida Gators", school: "Florida", nickname: "Gators", abbr: "FLA", ticker: "FLORIDA", conference: "SEC", mint: "", status: "running", polymarketId: "3958291", color: "#0021a5", stripe: "#fa4616", on: CHALK },
  { id: "uconn", name: "UConn Huskies", school: "UConn", nickname: "Huskies", abbr: "UC", ticker: "UCONN", conference: "BIGEAST", mint: "", status: "running", polymarketId: "3958294", color: "#000e2f", stripe: "#a2aaad", on: CHALK },
  { id: "arizona", name: "Arizona Wildcats", school: "Arizona", nickname: "Wildcats", abbr: "ARIZ", ticker: "ARIZONA", conference: "BIG12", mint: "", status: "running", polymarketId: "3958296", color: "#cc0033", stripe: "#003366", on: CHALK },
  { id: "vanderbilt", name: "Vanderbilt Commodores", school: "Vanderbilt", nickname: "Commodores", abbr: "VU", ticker: "VANDY", conference: "SEC", mint: "", status: "running", polymarketId: "3958313", color: "#1c1c1c", stripe: "#cfae70", on: CHALK },
  { id: "texas", name: "Texas Longhorns", school: "Texas", nickname: "Longhorns", abbr: "TEX", ticker: "TEXAS", conference: "SEC", mint: "", status: "running", polymarketId: "3958299", color: "#bf5700", stripe: "#f6f3ec", on: CHALK },
  { id: "kansas", name: "Kansas Jayhawks", school: "Kansas", nickname: "Jayhawks", abbr: "KU", ticker: "KANSAS", conference: "BIG12", mint: "", status: "running", polymarketId: "3958323", color: "#0051ba", stripe: "#e8000d", on: CHALK },
  { id: "texas-tech", name: "Texas Tech Red Raiders", school: "Texas Tech", nickname: "Red Raiders", abbr: "TTU", ticker: "TEXASTECH", conference: "BIG12", mint: "", status: "running", polymarketId: "3958309", color: "#cc0000", stripe: "#101010", on: CHALK },
  { id: "st-johns", name: "St. John's Red Storm", school: "St. John's", nickname: "Red Storm", abbr: "SJU", ticker: "STJOHNS", conference: "BIGEAST", mint: "", status: "running", polymarketId: "3958308", color: "#ba0c2f", stripe: "#f6f3ec", on: CHALK },
  { id: "michigan-state", name: "Michigan State Spartans", school: "Michigan State", nickname: "Spartans", abbr: "MSU", ticker: "MSU", conference: "BIGTEN", mint: "", status: "running", polymarketId: "3958295", color: "#18453b", stripe: "#f6f3ec", on: CHALK },
  { id: "virginia", name: "Virginia Cavaliers", school: "Virginia", nickname: "Cavaliers", abbr: "UVA", ticker: "VIRGINIA", conference: "ACC", mint: "", status: "running", polymarketId: "3958298", color: "#232d4b", stripe: "#f84c1e", on: CHALK },
  { id: "west-virginia", name: "West Virginia Mountaineers", school: "West Virginia", nickname: "Mountaineers", abbr: "WVU", ticker: "WVU", conference: "BIG12", mint: "", status: "running", polymarketId: "3958324", color: "#002855", stripe: "#eaaa00", on: CHALK },
  { id: "louisville", name: "Louisville Cardinals", school: "Louisville", nickname: "Cardinals", abbr: "LOU", ticker: "LOUISVILLE", conference: "ACC", mint: "", status: "running", polymarketId: "3958307", color: "#ad0000", stripe: "#101010", on: CHALK },
  { id: "indiana", name: "Indiana Hoosiers", school: "Indiana", nickname: "Hoosiers", abbr: "IND", ticker: "INDIANA", conference: "BIGTEN", mint: "", status: "running", polymarketId: "3958320", color: "#990000", stripe: "#eeedeb", on: CHALK },
];

// Every other team on the title market gets no coin, but its odds still count toward the
// conference race. "OTHER" = outside the five coin conferences. "Miami" on Polymarket is read as
// Miami (FL), ACC.
export const OTHER_TEAMS: { name: string; conference: Conference | "OTHER"; polymarketId: string }[] = [
  { name: "Miami", conference: "ACC", polymarketId: "3958310" },
  { name: "UCLA", conference: "BIGTEN", polymarketId: "3958311" },
  { name: "Iowa State", conference: "BIG12", polymarketId: "3958312" },
  { name: "Gonzaga", conference: "OTHER", polymarketId: "3958301" },
  { name: "Iowa", conference: "BIGTEN", polymarketId: "3958332" },
  { name: "Nebraska", conference: "BIGTEN", polymarketId: "3958322" },
  { name: "BYU", conference: "BIG12", polymarketId: "3958305" },
  { name: "USC", conference: "BIGTEN", polymarketId: "3958303" },
  { name: "Kentucky", conference: "SEC", polymarketId: "3958306" },
  { name: "Texas A&M", conference: "SEC", polymarketId: "3958338" },
  { name: "Alabama", conference: "SEC", polymarketId: "3958314" },
  { name: "Tennessee", conference: "SEC", polymarketId: "3958300" },
  { name: "Arkansas", conference: "SEC", polymarketId: "3958304" },
  { name: "Oklahoma State", conference: "BIG12", polymarketId: "3958334" },
  { name: "TCU", conference: "BIG12", polymarketId: "3958318" },
  { name: "Missouri", conference: "SEC", polymarketId: "3958316" },
  { name: "Michigan", conference: "BIGTEN", polymarketId: "3958297" },
  { name: "Creighton", conference: "BIGEAST", polymarketId: "3958340" },
  { name: "North Carolina", conference: "ACC", polymarketId: "3958321" },
  { name: "Georgia", conference: "SEC", polymarketId: "3958342" },
  { name: "Ohio State", conference: "BIGTEN", polymarketId: "3958319" },
  { name: "Providence", conference: "BIGEAST", polymarketId: "3958336" },
  { name: "Wisconsin", conference: "BIGTEN", polymarketId: "3958327" },
  { name: "VCU", conference: "OTHER", polymarketId: "3958329" },
  { name: "Oregon", conference: "BIGTEN", polymarketId: "3958328" },
  { name: "Oklahoma", conference: "SEC", polymarketId: "3958326" },
  { name: "Saint Louis", conference: "OTHER", polymarketId: "3958325" },
  { name: "Villanova", conference: "BIGEAST", polymarketId: "3958317" },
  { name: "Purdue", conference: "BIGTEN", polymarketId: "3958315" },
];

// Still alive in the hunt for the title.
export const isAlive = (t: Team) => t.status !== "out";

export function statusLabel(t: Team) {
  switch (t.status) {
    case "running":
      return "Alive";
    case "out":
      return t.outAt ? `Out · ${stageLabel(t.outAt)}` : "Out";
    case "nominee":
      return "Finalist";
    case "winner":
      return "Champion";
  }
}

// Visual tone for status chips: alive, out, or a crowned result.
export function statusTone(t: Team): "alive" | "out" | "gold" {
  return t.status === "out" ? "out" : t.status === "nominee" || t.status === "winner" ? "gold" : "alive";
}

// "1 · East" once the field is set, else "".
export const seedLine = (t: Pick<Team, "seed" | "region">) => (t.seed ? `${t.seed} seed${t.region ? ` · ${t.region}` : ""}` : "");
