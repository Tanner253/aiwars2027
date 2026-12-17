import type { Conference } from "./candidates";

// Group coins, launched from the creator wallet like the labs: their fees feed the $AIWARS burn
// too. `conference` picks the card colour. Leave `mint` empty: the site fills it in from the
// crank's coin list by ticker or name (an address typed here still wins).
export type GroupCoin = { id: string; name: string; ticker: string; conference: Conference; mint: string };

export const GROUP_COINS: GroupCoin[] = [
  { id: "usa", name: "USA AI", ticker: "USAAI", conference: "USA", mint: "" },
  { id: "china", name: "China AI", ticker: "CHINAAI", conference: "CHINA", mint: "" },
];

export const groupKey = (id: string) => `group:${id}`;
