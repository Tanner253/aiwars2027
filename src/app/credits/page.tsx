import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import { Wrap } from "@/components/ui";
import { SITE } from "@/config/site";

export const metadata: Metadata = { title: "Data & credits" };

const ROWS: { what: string; who: string; href?: string }[] = [
  { what: "#1 odds and USA vs China odds", who: "Polymarket, “Best AI Company” series (the open checkpoint market that closes next)", href: "https://polymarket.com/event/which-company-has-best-ai-model-end-of-2026" },
  { what: "Checkpoint results", who: "The Text Arena leaderboard at arena.ai, as checked by Polymarket's markets", href: "https://arena.ai/leaderboard" },
  { what: "Coin prices, market caps and volume", who: "DexScreener public API, with Jupiter for coins quoted in $AIWARS", href: "https://dexscreener.com" },
  { what: "Burned total", who: "Read straight from the Solana chain", href: "https://solscan.io" },
  { what: "Fee-engine totals and holder counts", who: "Published by the project's crank after every cycle" },
  { what: "Fonts", who: "Chakra Petch, Saira Condensed, Geist and JetBrains Mono, under the SIL Open Font License", href: "https://fonts.google.com" },
  { what: "Lab cards, badges, the leaderboard art and the Scale Up game", who: "Drawn and written for this site; no AI lab's logo, artwork or marks are used" },
];

export default function CreditsPage() {
  return (
    <>
      <PageHero
        title="Data & credits"
        subtitle={`Where every live number on ${SITE.name} comes from. Lab names identify the companies the coins are about; this site is not affiliated with, or endorsed by, any AI lab, company, leaderboard or model.`}
      />
      <Wrap className="pt-12">
        <ul className="panel divide-y divide-edge overflow-hidden rounded-xl">
          {ROWS.map((r) => (
            <li key={r.what} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3 text-sm">
              <span className="font-bold">{r.what}</span>
              <span className="text-snow/70">
                {r.href ? (
                  <a href={r.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-sky">
                    {r.who}
                  </a>
                ) : (
                  r.who
                )}
              </span>
            </li>
          ))}
        </ul>
      </Wrap>
    </>
  );
}
