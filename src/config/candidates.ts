import { stageLabel, type StageId } from "./race";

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
  // pump.fun contract address; leave "" until the coin is live.
  mint: string;
  status: Status;
  outAt?: StageId;
  outDate?: string;
  // The lab's outcome names on Polymarket's "best AI lab" markets (some labs appear under two
  // names, e.g. xAI and SpaceXAI). The site reads the live odds by these names.
  pm: string[];
  // Badge colours: fill, stripe, and readable text on the fill. Our own palette, not the labs'.
  color: string;
  stripe: string;
  on: string;
};

const SNOW = "#f2f0fa";
const INK = "#07060b";

// The five featured labs. Odds for every other named outcome are grouped separately.
export const TEAMS: Team[] = [
  { id: "openai", name: "OpenAI", school: "OpenAI", nickname: "San Francisco", abbr: "OAI", ticker: "OAIWIN", mint: "", status: "running", pm: ["OpenAI"], color: "#159e82", stripe: "#2af6c2", on: SNOW },
  { id: "anthropic", name: "Anthropic", school: "Anthropic", nickname: "San Francisco", abbr: "ANT", ticker: "ANTHWIN", mint: "", status: "running", pm: ["Anthropic"], color: "#ee926b", stripe: "#ff794c", on: INK },
  { id: "google", name: "Google", school: "Google", nickname: "Mountain View", abbr: "GOO", ticker: "GOOGWIN", mint: "", status: "running", pm: ["Google"], color: "#fafafa", stripe: "#ffda28", on: INK },
  { id: "meta", name: "Meta", school: "Meta", nickname: "Menlo Park", abbr: "META", ticker: "METAWIN", mint: "", status: "running", pm: ["Meta"], color: "#2167ee", stripe: "#55a2ff", on: SNOW },
  { id: "xai", name: "xAI", school: "xAI", nickname: "Palo Alto", abbr: "XAI", ticker: "XAIWIN", mint: "", status: "running", pm: ["xAI", "SpaceXAI"], color: "#050508", stripe: "#ff4caa", on: SNOW },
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
