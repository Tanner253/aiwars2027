// Everything you'd want to edit before launch lives in this folder.

export const SITE = {
  name: "AI Wars 2027",
  ticker: "AIWARS",
  url: "https://aiwars2027.vercel.app",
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
    { label: "X", href: "https://x.com/aiwarspf" },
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
export const ANNOUNCEMENT: { tag: string; title: string; text?: string; ctas?: { label: string; href: string }[] } | null = null;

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
