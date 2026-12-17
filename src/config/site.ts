// Everything you'd want to edit before launch lives in this folder.
import { TEAMS } from "./candidates";

export const SITE = {
  name: "AI Wars 2027",
  ticker: "AIWARS",
  url: "https://www.aiwars2027.fun",
  // Paste the $AIWARS contract address here once it's live on pump.fun.
  mainMint: "",
  totalSupply: 1_000_000_000,
  // The 2027 crown: whoever holds #1 on the Text Arena leaderboard at noon ET, Dec 31, 2027.
  // The 2026 crown (Dec 31, 2026) is the first checkpoint (titleDay).
  gameDay: "2027-12-31T12:00:00-05:00",
  gameName: "2027 Crown",
  venue: "Text Arena leaderboard",
  titleDay: "2026-12-31",
  titleName: "2026 Crown",
  socials: [
    { label: "X", href: "" },
    { label: "Telegram", href: "" },
    { label: "TikTok", href: "" },
    { label: "Instagram", href: "" },
  ],
  // The crank's stats, served from MongoDB by the site's own read-only route (see README).
  statsUrl: "/api/stats/",
  // Polymarket's "Best AI Company" series: one market per checkpoint, one outcome per lab. The site
  // follows the next checkpoint to close on its own (see fetchRaceOdds in lib/market.ts).
  polymarketSeries: "10030",
  polymarketEvent: "https://polymarket.com/event/which-company-has-best-ai-model-end-of-2026",
  marketRefreshMs: 60_000,
  oddsRefreshMs: 300_000,
};

// Optional banner under the home hero (giveaways, launches). Set to null to hide.
// Internal links (starting with "/") open in the same tab.
export const ANNOUNCEMENT: { tag: string; title: string; text?: string; ctas?: { label: string; href: string }[] } | null = {
  tag: "Pick'em",
  title: "Call the top two labs of 2027, and who holds #1.",
  text: "Make your picks, share them, and see how they score when the 2027 crown is decided.",
  ctas: [{ label: "Make your picks →", href: "/race/?view=pickem" }],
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
    body: `Every cycle, creator fees are claimed across all ${N} lab coins and the main $AIWARS coin.`,
  },
  {
    num: "02",
    title: "Buy & Burn",
    body: "A portion of the lab-coin fees market-buys $AIWARS and permanently burns it, contracting circulating supply every cycle.",
  },
  {
    num: "03",
    title: "LP",
    body: "The rest, paired with a share of $AIWARS's own fees, is deposited into the $AIWARS liquidity pool to deepen on-chain liquidity.",
  },
  {
    num: "04",
    title: "Marketing",
    body: "Marketing is funded by a share of $AIWARS's own creator fees, plus the trading fees earned from the LP deposit, fueling giveaways, bounties and launch-day marketing.",
  },
] as const;

export const PAIRING = {
  title: "Every lab is paired to $AIWARS",
  intro: "Lab coins are paired to $AIWARS through the fee engine. Every trade on any lab pays into the main coin.",
  points: [
    {
      title: "Constant buy pressure",
      body: "A portion of every lab coin's fees market-buys $AIWARS, every cycle, no matter who is pumping.",
    },
    {
      title: "Shrinking supply",
      body: "Every $AIWARS the engine buys is burned. Supply only goes one way.",
    },
    {
      title: "Deeper liquidity",
      body: "The rest of the fees go into the $AIWARS pool, so bigger buys move the price less.",
    },
    {
      title: "The whole race in one coin",
      body: "Labs rise and fall. $AIWARS collects from all of them, so whoever wins, $AIWARS wins.",
    },
    {
      title: "News is fuel",
      body: "Model launches, benchmark wins, outages and leaderboard flips move lab coins. More trading means more fees and more burn.",
    },
  ],
};
