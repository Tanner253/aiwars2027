import { stageLabel, type StageId } from "./race";

// The two group coins. Labs outside them (Mistral, and every lab without a coin listed in
// OTHER_TEAMS as "OTHER") count as the rest of the field.
export type Conference = "USA" | "CHINA";
export type Region = "Americas" | "Asia" | "Europe";

// running: in the race. out: dropped out (set outAt). nominee: one of the top two at the 2027
// crown. winner: holds #1 on the leaderboard at the 2027 crown (Dec 31, 2027).
export type Status = "running" | "out" | "nominee" | "winner";

export type Team = {
  id: string;
  // The lab's name, exactly as it appears inside the coin's name on pump.fun ("OpenAI" in
  // "OpenAI to Win"). The site matches coins on this first, then on the ticker.
  name: string;
  // The lab as people say it, shown wherever space is short.
  school: string;
  // A one-line description of the lab (home city), shown under its name.
  nickname: string;
  // Short code, shown on the lab's badge.
  abbr: string;
  ticker: string;
  conference: Conference | "OTHER";
  // pump.fun contract address; leave "" until the coin is live.
  mint: string;
  status: Status;
  outAt?: StageId;
  outDate?: string;
  seed?: number;
  region?: Region;
  // The lab's outcome names on Polymarket's "best AI lab" markets (some labs appear under two
  // names, e.g. xAI and SpaceXAI). The site reads the live odds by these names.
  pm: string[];
  // Badge colours: fill, stripe, and readable text on the fill. Our own palette, not the labs'.
  color: string;
  stripe: string;
  on: string;
};

// color = group fill; on = readable text color on that fill; text = the group's colour as text on
// the dark page. Our own palette. OTHER is every lab outside the two (no group coin).
export const CONFERENCES: Record<Conference | "OTHER", { name: string; short: string; color: string; on: string; text: string }> = {
  USA: { name: "United States labs", short: "USA", color: "var(--color-usa)", on: "var(--color-snow)", text: "var(--color-usa-hi)" },
  CHINA: { name: "Chinese labs", short: "China", color: "var(--color-china)", on: "var(--color-snow)", text: "var(--color-china-hi)" },
  OTHER: { name: "Rest of the world", short: "World", color: "var(--color-steel)", on: "var(--color-snow)", text: "var(--color-fog)" },
};

// Display order: the two groups side by side, everywhere they appear.
export const CONFERENCE_ORDER: Conference[] = ["USA", "CHINA"];

const SNOW = "#f2f0fa";
const INK = "#07060b";

// Roster: the ten labs with a coin, ordered by Polymarket's odds of holding the #1 model at the
// end of 2026 (Dec 17, 2026). Names only: no lab's logo or marks are used anywhere on the site.
export const TEAMS: Team[] = [
  { id: "openai", name: "OpenAI", school: "OpenAI", nickname: "San Francisco", abbr: "OAI", ticker: "OAIWIN", conference: "USA", mint: "", status: "running", region: "Americas", pm: ["OpenAI"], color: "#35e8d5", stripe: "#07060b", on: INK },
  { id: "anthropic", name: "Anthropic", school: "Anthropic", nickname: "San Francisco", abbr: "ANT", ticker: "ANTHWIN", conference: "USA", mint: "", status: "running", region: "Americas", pm: ["Anthropic"], color: "#b28cff", stripe: "#07060b", on: INK },
  { id: "google", name: "Google", school: "Google", nickname: "Mountain View", abbr: "GOO", ticker: "GOOGWIN", conference: "USA", mint: "", status: "running", region: "Americas", pm: ["Google"], color: "#3f6dff", stripe: "#f2f0fa", on: SNOW },
  { id: "meta", name: "Meta", school: "Meta", nickname: "Menlo Park", abbr: "META", ticker: "METAWIN", conference: "USA", mint: "", status: "running", region: "Americas", pm: ["Meta"], color: "#5ec8ff", stripe: "#07060b", on: INK },
  { id: "xai", name: "xAI", school: "xAI", nickname: "Palo Alto", abbr: "XAI", ticker: "XAIWIN", conference: "USA", mint: "", status: "running", region: "Americas", pm: ["xAI", "SpaceXAI"], color: "#d9d6e4", stripe: "#07060b", on: INK },
  { id: "alibaba", name: "Alibaba", school: "Alibaba", nickname: "Hangzhou", abbr: "ALI", ticker: "BABAWIN", conference: "CHINA", mint: "", status: "running", region: "Asia", pm: ["Alibaba"], color: "#ff6b4a", stripe: "#07060b", on: INK },
  { id: "deepseek", name: "DeepSeek", school: "DeepSeek", nickname: "Hangzhou", abbr: "DS", ticker: "DSWIN", conference: "CHINA", mint: "", status: "running", region: "Asia", pm: ["DeepSeek"], color: "#4c5bff", stripe: "#c9ceff", on: SNOW },
  { id: "moonshot", name: "Moonshot", school: "Moonshot", nickname: "Beijing", abbr: "MOON", ticker: "MOONWIN", conference: "CHINA", mint: "", status: "running", region: "Asia", pm: ["Moonshot"], color: "#2a2540", stripe: "#f2f0fa", on: SNOW },
  { id: "zai", name: "Z.ai", school: "Z.ai", nickname: "Beijing", abbr: "ZAI", ticker: "ZAIWIN", conference: "CHINA", mint: "", status: "running", region: "Asia", pm: ["Z.ai"], color: "#2fe39a", stripe: "#07060b", on: INK },
  { id: "mistral", name: "Mistral", school: "Mistral", nickname: "Paris", abbr: "MIS", ticker: "MISTWIN", conference: "OTHER", mint: "", status: "running", region: "Europe", pm: ["Mistral"], color: "#ffc83d", stripe: "#07060b", on: INK },
];

// Every other lab on Polymarket's markets gets no coin, but its odds still count toward the
// USA vs China race.
export const OTHER_TEAMS: { name: string; conference: Conference | "OTHER"; pm: string[] }[] = [
  { name: "Amazon", conference: "USA", pm: ["Amazon"] },
  { name: "Microsoft", conference: "USA", pm: ["Microsoft"] },
  { name: "Nvidia", conference: "USA", pm: ["Nvidia"] },
  { name: "Thinking Machines", conference: "USA", pm: ["Thinking Machines"] },
  { name: "ByteDance", conference: "CHINA", pm: ["ByteDance"] },
  { name: "Baidu", conference: "CHINA", pm: ["Baidu"] },
  { name: "Tencent", conference: "CHINA", pm: ["Tencent"] },
  { name: "Xiaomi", conference: "CHINA", pm: ["Xiaomi"] },
  { name: "MiniMax", conference: "CHINA", pm: ["MiniMax"] },
  { name: "Meituan", conference: "CHINA", pm: ["Meituan"] },
  { name: "StepFun", conference: "CHINA", pm: ["StepFun"] },
];

// Still in the race for the crown.
export const isAlive = (t: Team) => t.status !== "out";

export function statusLabel(t: Team) {
  switch (t.status) {
    case "running":
      return "In the race";
    case "out":
      return t.outAt ? `Out · ${stageLabel(t.outAt)}` : "Out";
    case "nominee":
      return "Top two";
    case "winner":
      return "2027 crown";
  }
}

// Visual tone for status chips: in the race, out, or a crowned result.
export function statusTone(t: Team): "alive" | "out" | "gold" {
  return t.status === "out" ? "out" : t.status === "nominee" || t.status === "winner" ? "gold" : "alive";
}

// Where the lab is based, e.g. "San Francisco".
export const seedLine = (t: Pick<Team, "nickname">) => t.nickname;
