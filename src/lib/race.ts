import { TEAMS, isAlive, type Team } from "@/config/candidates";
import { CURRENT_STAGE, stageIndex, type StageId } from "@/config/race";

// The road to the Final Four as bracket columns, one per round. The title game sits past the last
// column. The Opening Round shares the Round of 64 column: top teams skip it.
export const ROAD = [
  { id: "season", label: "Regular Season", short: "Season", stages: ["season", "conftourney"] },
  { id: "r64", label: "Round of 64", short: "Round of 64", stages: ["opening", "first"] },
  { id: "r32", label: "Round of 32", short: "Round of 32", stages: ["second"] },
  { id: "sweet16", label: "Sweet 16", short: "Sweet 16", stages: ["sweet16"] },
  { id: "elite8", label: "Elite Eight", short: "Elite Eight", stages: ["elite8"] },
  { id: "finalfour", label: "Final Four", short: "Final Four", stages: ["finalfour"] },
] as const satisfies readonly { id: string; label: string; short: string; stages: readonly StageId[] }[];

export type RoadId = (typeof ROAD)[number]["id"];

const columnOf = (stage: StageId) => ROAD.findIndex((col) => (col.stages as readonly StageId[]).includes(stage));

// Index of the furthest road column the season itself has reached (title game = past the last column).
export const currentColumn = () => (CURRENT_STAGE === "title" ? ROAD.length : columnOf(CURRENT_STAGE));

// Furthest column a team reached. Finalists and the champion made it all the way.
export function reachedColumn(t: Team) {
  if (t.status === "nominee" || t.status === "winner") return ROAD.length - 1;
  if (t.status === "out") return t.outAt ? Math.max(0, Math.min(columnOf(t.outAt), ROAD.length - 1)) : 0;
  return Math.min(currentColumn(), ROAD.length - 1);
}

// The two teams in the title game (finalists, then the champion once crowned).
export const finalists = () => TEAMS.filter((t) => t.status === "nominee" || t.status === "winner");
export const winner = () => TEAMS.find((t) => t.status === "winner");

// Higher = lasted longer. Used to order lists (champion, finalists, still alive, then by how late
// they were knocked out).
export function survival(t: Team) {
  if (t.status === "winner") return 100;
  if (t.status === "nominee") return 90;
  if (isAlive(t)) return 80;
  return t.outAt ? stageIndex(t.outAt) : 0;
}

// ---- Pick'em: two finalists and the national champion

export type Ballot = { F1: string | null; F2: string | null; W: string | null };
export const EMPTY_BALLOT: Ballot = { F1: null, F2: null, W: null };

const byId = (id: string | null) => (id ? TEAMS.find((t) => t.id === id) : undefined);
export const ballotTeam = byId;

// Drop picks that no longer make sense (unknown ids, the same team twice, a champion who isn't one
// of the two finalists).
export function cleanBallot(b: Partial<Ballot> | null | undefined): Ballot {
  const F1 = byId(b?.F1 ?? null) ? b!.F1! : null;
  const F2 = byId(b?.F2 ?? null) && b!.F2 !== F1 ? b!.F2! : null;
  const w = byId(b?.W ?? null);
  const W = w && (w.id === F1 || w.id === F2) ? w.id : null;
  return { F1, F2, W };
}

// Share code: team ids joined by "." (empty slot = "-"), e.g. "duke.houston.duke".
export const encodeBallot = (b: Ballot) => [b.F1, b.F2, b.W].map((x) => x ?? "-").join(".");
export function decodeBallot(code: string | null): Ballot | null {
  if (!code) return null;
  const [F1, F2, W] = code.split(".").map((x) => (x && x !== "-" ? x : null));
  const b = cleanBallot({ F1, F2, W });
  return b.F1 || b.F2 || b.W ? b : null;
}

// Picks scored only where the tournament has decided. Finalists count in either slot.
export function scoreBallot(b: Ballot) {
  const known = finalists().map((t) => t.id);
  const champ = winner()?.id ?? null;
  const picked = [b.F1, b.F2].filter((x): x is string => Boolean(x));
  const finalistsRight = Math.min(known.length, picked.filter((id) => known.includes(id)).length);
  return {
    // A finalist slot is "right" when its pick reached the title game; "wrong" only once both are known.
    verdict: (slot: keyof Ballot): "right" | "wrong" | null => {
      const id = b[slot];
      if (!id) return null;
      if (slot === "W") return champ ? (id === champ ? "right" : "wrong") : null;
      if (known.includes(id)) return "right";
      return known.length === 2 || TEAMS.find((t) => t.id === id)?.status === "out" ? "wrong" : null;
    },
    decided: known.length + (champ ? 1 : 0),
    right: finalistsRight + (champ && b.W === champ ? 1 : 0),
  };
}
