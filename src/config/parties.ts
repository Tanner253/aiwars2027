import type { Conference } from "./candidates";

// Conference coins, launched from the creator wallet like the teams: their fees feed the $MADNESS
// burn too. `conference` picks the card colour. Leave `mint` empty: the site fills it in from the
// crank's coin list by ticker or name (an address typed here still wins).
export type GroupCoin = { id: string; name: string; ticker: string; conference: Conference; mint: string };

export const GROUP_COINS: GroupCoin[] = [
  { id: "big12", name: "Big 12", ticker: "BIG12", conference: "BIG12", mint: "" },
  { id: "sec", name: "SEC", ticker: "SEC", conference: "SEC", mint: "" },
  { id: "bigten", name: "Big Ten", ticker: "BIGTEN", conference: "BIGTEN", mint: "" },
  { id: "acc", name: "ACC", ticker: "ACC", conference: "ACC", mint: "" },
  { id: "bigeast", name: "Big East", ticker: "BIGEAST", conference: "BIGEAST", mint: "" },
];

export const groupKey = (id: string) => `group:${id}`;
