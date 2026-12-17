// Everything you'd want to edit before launch lives in this folder.
import { TEAMS } from "./candidates";

export const SITE = {
  name: "March Madness 2027",
  ticker: "MADNESS",
  url: "https://www.marchmadness2027.fun",
  // Paste the $MADNESS contract address here once it's live on pump.fun.
  mainMint: "2i1xvk2SmReQZ6Ute1PXmKTUSjArM2sLinWqDwhhpump",
  totalSupply: 1_000_000_000,
  // The Final Four, Saturday, April 3, 2027. Midnight Eastern until tip-off times are announced.
  // The national championship game follows on Monday, April 5 (titleDay).
  gameDay: "2027-04-03T00:00:00-04:00",
  gameName: "Final Four",
  venue: "Ford Field · Detroit",
  titleDay: "2027-04-05",
  titleName: "National Championship",
  socials: [
    { label: "X", href: "" },
    { label: "Telegram", href: "" },
    { label: "TikTok", href: "" },
    { label: "Instagram", href: "" },
  ],
  // The crank's stats, served from MongoDB by the site's own read-only route (see README).
  statsUrl: "/api/stats/",
  // Polymarket's "2027 Men's College Basketball National Champion" event: one market per team.
  // Conference odds are the sum of each conference's team markets (see OTHER_TEAMS).
  polymarketEvent: "https://polymarket.com/event/2027-mens-college-basketball-national-champion",
  marketRefreshMs: 60_000,
  oddsRefreshMs: 300_000,
};

// Optional banner under the home hero (giveaways, launches). Set to null to hide.
// Internal links (starting with "/") open in the same tab.
export const ANNOUNCEMENT: { tag: string; title: string; text?: string; ctas?: { label: string; href: string }[] } | null = {
  tag: "Pick'em",
  title: "Call both finalists and the national champion.",
  text: "Make your picks, share them, and see how they score as the tournament plays out.",
  ctas: [{ label: "Make your picks →", href: "/road/?view=pickem" }],
};

// The Pick'em game. Set prize to e.g. { winners: 10, solEach: 0.5, rules: "..." } to run a
// giveaway; null shows the game without a prize.
export const BALLOT: { prize: { winners: number; solEach: number; rules: string } | null } = {
  prize: null,
};

// Fan Card: a holder leaderboard built from JSON the claim process publishes.
// Leave enabled false until those files exist; the page then shows a "roster opens at launch" state.
export const VOTER_CARD = {
  enabled: false,
  rosterUrl: "/data/roster/",
};

export const pumpUrl = (mint: string) => `https://pump.fun/coin/${mint}`;

const N = TEAMS.length;

export const ENGINE_STEPS = [
  {
    num: "01",
    title: "Claim",
    body: `Every cycle, creator fees are claimed across all ${N} team coins and the main $MADNESS coin.`,
  },
  {
    num: "02",
    title: "Buy & Burn",
    body: "A portion of the team-coin fees market-buys $MADNESS and permanently burns it, contracting circulating supply every cycle.",
  },
  {
    num: "03",
    title: "LP",
    body: "The rest, paired with a share of $MADNESS's own fees, is deposited into the $MADNESS liquidity pool to deepen on-chain liquidity.",
  },
  {
    num: "04",
    title: "Marketing",
    body: "Marketing is funded by a share of $MADNESS's own creator fees, plus the trading fees earned from the LP deposit, fueling giveaways, bounties and game-day marketing.",
  },
] as const;

export const PAIRING = {
  title: "Every team is paired to $MADNESS",
  intro: "Team coins are paired to $MADNESS through the fee engine. Every trade on any team pays into the main coin.",
  points: [
    {
      title: "Constant buy pressure",
      body: "A portion of every team coin's fees market-buys $MADNESS, every cycle, no matter who is pumping.",
    },
    {
      title: "Shrinking supply",
      body: "Every $MADNESS the engine buys is burned. Supply only goes one way.",
    },
    {
      title: "Deeper liquidity",
      body: "The rest of the fees go into the $MADNESS pool, so bigger buys move the price less.",
    },
    {
      title: "The whole race in one coin",
      body: "Teams rise and fall. $MADNESS collects from all of them, so whoever wins, $MADNESS wins.",
    },
    {
      title: "News is fuel",
      body: "Games, injuries, upsets and tournament exits move team coins. More trading means more fees and more burn.",
    },
  ],
};
