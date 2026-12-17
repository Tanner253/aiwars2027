export type Game = "race" | "scale";
export type Period = "all" | "today";

export const GAME_NAMES = { race: "Overdrive", scale: "Scale Up" } as const;
export const METRICS = { race: "Rings", scale: "Layers" } as const;
export const isGame = (game: unknown): game is Game => game === "race" || game === "scale";
export const nameRule = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,11}$/;
export const nameHint = "Use 2–12 letters, numbers, dashes or underscores. Start with a letter or number.";

export type Score = {
  rank: number;
  name: string;
  tag: string;
  score: number;
  detail: number;
  at: number;
  pilot: number;
  mine: boolean;
};
export type Board = {
  rows: Score[];
  self: Score | null;
  total: number;
  asOf: number;
};
export const digits = (n:number) => n.toLocaleString("en-US");
export const scoreboard = (game:Game) => "/leaderboards/?game="+game;
