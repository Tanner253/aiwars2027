"use client";

import { ArrowRight, ArrowUpRight, ChartNoAxesCombined, Coins, Database, Flag, Flame, RefreshCw } from "lucide-react";
import Link from "next/link";
import { SITE } from "@/config/site";
import { useMarket } from "@/lib/market-context";

export default function Sources() {
  const { oddsUrl, mints } = useMarket();
  const sources = [
    {
      title: "Polymarket",
      Icon: ChartNoAxesCombined,
      href: oddsUrl,
      detail: "Lab odds come from the next open Best AI Company market. “Rest of the field” sums other named labs. Placeholder outcomes are excluded. Market prices can total more or less than 100%.",
    },
    {
      title: "Text Arena",
      Icon: Flag,
      href: "https://arena.ai/leaderboard",
      detail: "The lab in first place at noon ET wins each checkpoint. Checks fall on the 15th and the last day of the month.",
    },
    {
      title: "DEX Screener",
      Icon: Coins,
      href: mints.main ? `https://dexscreener.com/solana/${mints.main}` : "https://dexscreener.com/solana",
      detail: "Token prices, market caps, liquidity, 24-hour changes and trading volume once coins launch.",
    },
    {
      title: "Jupiter",
      Icon: RefreshCw,
      href: "https://jup.ag/",
      detail: "A second source for tokens without a US dollar price on DEX Screener.",
    },
    {
      title: "Solana",
      Icon: Flame,
      href: mints.main ? `https://solscan.io/token/${mints.main}` : "https://solscan.io/",
      detail: `The burn meter subtracts the current $${SITE.ticker} supply on Solana from the initial supply. You can verify it on Solscan.`,
    },
    {
      title: "Fee engine",
      Icon: Database,
      href: "/aiwars/#how-it-works",
      detail: "After each cycle, the project publishes fee totals, holder counts and the list of launched coins.",
    },
  ];
  const row = "group flex items-center gap-4 p-5 transition-colors hover:bg-white/[0.035] sm:gap-6 sm:p-6";
  const arrow = "shrink-0 text-fog transition-colors group-hover:text-[var(--accent)]";

  return (
    <ul className="panel divide-y divide-edge">
      {sources.map(({ title, Icon, href, detail }) => {
        const content = (
          <>
            <Icon size={22} strokeWidth={1.7} className="hidden shrink-0 text-[var(--accent)] sm:block" />
            <div className="flex-1">
              <h3 className="mb-1 text-base font-semibold">{title}</h3>
              <p className="text-sm leading-relaxed text-fog">{detail}</p>
            </div>
          </>
        );
        return (
          <li key={title}>
            {href.startsWith("/") ? (
              <Link href={href} className={row}>{content}<ArrowRight size={18} className={arrow} /></Link>
            ) : (
              <a href={href} target="_blank" rel="noopener noreferrer" className={row}>{content}<ArrowUpRight size={18} className={arrow} /></a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
