import { TEAMS, isAlive, type Team } from "@/config/candidates";
import { CURRENT_STAGE, stageIndex } from "@/config/race";

// The two labs on top at the 2027 crown (set status "nominee"), then the one holding #1 ("winner").
export const finalists = () => TEAMS.filter((t) => t.status === "nominee" || t.status === "winner");
export const winner = () => TEAMS.find((t) => t.status === "winner");

// Higher = further along. Used to order lists (the crown, the top two, the rest still in the race).
export function survival(t: Team) {
  if (t.status === "winner") return 100;
  if (t.status === "nominee") return 90;
  if (isAlive(t)) return 80;
  return t.outAt ? stageIndex(t.outAt) : 0;
}

// Stage the year has reached, 0-based.
export const currentStage = () => stageIndex(CURRENT_STAGE);

// ---- Pick'em: the top two labs at the 2027 crown, and which one holds #1

export type Ballot = { F1: string | null; F2: string | null; W: string | null };
export const EMPTY_BALLOT: Ballot = { F1: null, F2: null, W: null };

const byId = (id: string | null) => (id ? TEAMS.find((t) => t.id === id) : undefined);
export const ballotTeam = byId;

// Drop picks that no longer make sense (unknown ids, the same lab twice, a #1 who isn't one of the
// top two).
export function cleanBallot(b: Partial<Ballot> | null | undefined): Ballot {
  const F1 = byId(b?.F1 ?? null) ? b!.F1! : null;
  const F2 = byId(b?.F2 ?? null) && b!.F2 !== F1 ? b!.F2! : null;
  const w = byId(b?.W ?? null);
  const W = w && (w.id === F1 || w.id === F2) ? w.id : null;
  return { F1, F2, W };
}

// Share code: lab ids joined by "." (empty slot = "-"), e.g. "google.openai.google".
export const encodeBallot = (b: Ballot) => [b.F1, b.F2, b.W].map((x) => x ?? "-").join(".");
export function decodeBallot(code: string | null): Ballot | null {
  if (!code) return null;
  const [F1, F2, W] = code.split(".").map((x) => (x && x !== "-" ? x : null));
  const b = cleanBallot({ F1, F2, W });
  return b.F1 || b.F2 || b.W ? b : null;
}

// Picks scored only once the crown is decided. The top two count in either slot.
export function scoreBallot(b: Ballot) {
  const known = finalists().map((t) => t.id);
  const champ = winner()?.id ?? null;
  const picked = [b.F1, b.F2].filter((x): x is string => Boolean(x));
  const finalistsRight = Math.min(known.length, picked.filter((id) => known.includes(id)).length);
  return {
    // A top-two slot is "right" when its pick finished top two; "wrong" only once both are known.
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
