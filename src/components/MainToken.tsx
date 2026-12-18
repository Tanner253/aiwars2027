"use client";

import { ArrowDown, ArrowRight, ArrowRightLeft, ArrowUpRight, ChevronDown, Flame, Wallet } from "lucide-react";
import Link from "next/link";
import { TEAMS } from "@/config/candidates";
import { SITE } from "@/config/site";
import { changeColor, fmtNum, fmtPct, fmtSol, fmtUsd, timeAgo } from "@/lib/format";
import { DEMO, MAIN_KEY } from "@/lib/market";
import { useMarket } from "@/lib/market-context";
import { useNow } from "@/lib/useNow";
import BurnCam from "./BurnCam";
import BurnFeed from "./burns/BurnFeed";
import BuyButton from "./BuyButton";
import CopyAddress from "./CopyAddress";
import PageHero from "./PageHero";

const token = `$${SITE.ticker}`;
const coins = TEAMS.length + 1;
const heading = "font-display w-fit text-[clamp(30px,3vw,42px)] leading-tight";
const link = "inline-flex items-center gap-1.5 text-sm font-semibold transition-colors hover:text-[var(--accent)]";

const steps = [
  {
    Icon: ArrowRightLeft,
    title: "Trades generate fees",
    body: `Buys and sells on pump.fun generate creator fees. All ${coins} coins share one creator wallet.`,
  },
  {
    Icon: Wallet,
    title: "The engine collects",
    body: "When active, the engine checks for creator fees every five minutes and tracks each coin’s contribution.",
  },
  {
    Icon: Flame,
    title: "Buy and burn",
    body: `The engine uses a portion of those fees to buy ${token} on the open market, then permanently removes the tokens from supply.`,
  },
];

function HowItWorks({ mint }: { mint: string }) {
  const questions = [
    {
      title: "How can I verify the burn total?",
      answer: (
        <>
          Subtract the current supply on Solana from the original {fmtNum(SITE.totalSupply)} {token}.
          {mint ? (
            <a className={`${link} ml-2 text-snow`} href={`https://solscan.io/token/${mint}`} target="_blank" rel="noopener noreferrer">
              Check on Solscan <ArrowUpRight size={15} />
            </a>
          ) : " The contract address and a link to Solscan will appear here at launch."}
        </>
      ),
    },
    {
      title: `What if a coin trades against ${token}?`,
      answer: `When a lab coin trades against ${token} instead of SOL, its creator fees arrive in ${token}. The engine can burn those tokens directly.`,
    },
    {
      title: "Do I need to connect a wallet?",
      answer: "No. You can track odds, token prices and burns here without connecting a wallet. Trading takes place on pump.fun.",
    },
  ];

  return (
    <section id="how-it-works" aria-labelledby="engine-title">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="engine-title" className={heading}>How it works</h2>
        <Link href="/credits/" className={link}>Data sources <ArrowRight size={16} /></Link>
      </div>
      <ol className="panel grid divide-y divide-edge md:grid-cols-3 md:divide-x md:divide-y-0">
        {steps.map(({ Icon, title, body }, i) => (
          <li key={title} className="p-5 md:p-6 lg:p-8">
            <div className="mb-4 flex items-center justify-between md:mb-7">
              <Icon aria-hidden="true" size={28} strokeWidth={1.7} className="text-[var(--accent)]" />
              <span className="eyebrow" aria-hidden="true">0{i + 1}</span>
            </div>
            <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-fog lg:text-[15px]">{body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-4 divide-y divide-edge border-b border-edge">
        {questions.map(({ title, answer }) => (
          <details className="group" key={title}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-5 text-[15px] font-medium transition-colors hover:text-[var(--accent)] sm:text-base [&::-webkit-details-marker]:hidden">
              {title}
              <ChevronDown size={18} className="shrink-0 text-fog transition-transform group-open:rotate-180" />
            </summary>
            <p className="max-w-3xl pb-5 text-sm leading-relaxed text-fog sm:text-[15px]">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function MarketOverview() {
  const { markets, holders, mints, stats, marketsFailed, statsFailed } = useMarket();
  const market = markets[MAIN_KEY];
  const holder = holders[MAIN_KEY];
  const now = useNow(30_000);
  const engine = stats?.cycles ? stats : null;
  const dex = `https://dexscreener.com/solana/${mints.main}`;
  const metrics = [
    {
      label: "Price",
      value: fmtUsd(market?.priceUsd),
      detail: market && <span className={changeColor(market.change24h)}>{fmtPct(market.change24h)} · 24h</span>,
    },
    { label: "Market cap", value: fmtUsd(market?.marketCap) },
    { label: "24h volume", value: fmtUsd(market?.volume24h) },
    { label: "Liquidity", value: fmtUsd(market?.liquidityUsd) },
    {
      label: "Holders",
      value: fmtNum(holder?.count),
      detail: holder?.change24h != null && (
        <span className={changeColor(holder.change24h)}>
          {holder.change24h > 0 ? "+" : ""}{fmtNum(holder.change24h)} · 24h
        </span>
      ),
    },
    { label: "Tokens burned", value: fmtNum(stats?.totalBurned) },
    { label: "SOL routed", value: fmtSol(engine?.totalSolRouted) },
    { label: "Buy and burn", value: fmtSol(engine?.solToBurn) },
    {
      label: "Cycles",
      value: fmtNum(engine?.cycles),
      detail: stats?.lastCycleAt && now !== null && `Last run ${timeAgo(stats.lastCycleAt, now)}`,
    },
  ];

  return (
    <section aria-labelledby="market-title">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="market-title" className={heading}>Market &amp; burns</h2>
        {mints.main && !DEMO && (
          <a className={link} href={dex} target="_blank" rel="noopener noreferrer">
            DEX Screener <ArrowUpRight size={16} />
          </a>
        )}
      </div>
      {(marketsFailed || statsFailed) && (
        <p role="status" className="mb-4 text-sm text-fog">
          {marketsFailed && statsFailed ? "Market and burn" : marketsFailed ? "Market" : "Burn"} updates are unavailable. Showing the last known values where available.
        </p>
      )}
      <div className="grid gap-5 xl:grid-cols-[1fr_1.15fr]">
        <dl className={`panel grid grid-cols-2 gap-px overflow-hidden bg-edge sm:grid-cols-3 ${DEMO ? "xl:col-span-2" : ""}`}>
          {metrics.map(({ label, value, detail }) => (
            <div key={label} className="min-w-0 bg-plate p-4 max-sm:last:col-span-2 sm:px-5 sm:py-6">
              <dt className="eyebrow">{label}</dt>
              <dd className="mt-2 font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere] sm:text-lg">{value}</dd>
              {detail && <dd className="mt-1 text-xs text-fog">{detail}</dd>}
            </div>
          ))}
        </dl>
        {mints.main && !DEMO && (
          <iframe
            title={`${token} price chart`}
            src={`${dex}?embed=1&theme=dark&trades=0&info=0`}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="panel h-full min-h-90 w-full sm:min-h-105"
          />
        )}
      </div>
      <div className="mt-5"><BurnFeed limit={6} /></div>
    </section>
  );
}

export default function MainToken() {
  const { mints, stats } = useMarket();
  const mint = mints.main;
  const burnsStarted = !!mint && (stats?.totalBurned ?? 0) > 0;
  return (
    <>
      <PageHero
        kicker={mint ? "Solana · Main coin" : "Coming soon on pump.fun"}
        title={token}
        subtitle={`A share of creator fees from ${TEAMS.length} lab coins and the main coin ${burnsStarted ? "funds" : "will fund"} ${token} buybacks and burns on Solana.`}
        aside={<div className="max-w-[560px] lg:max-w-none"><BurnCam /></div>}
      >
        <div className="mt-6 flex flex-wrap items-center gap-4 max-[375px]:gap-2 max-[375px]:[&_.btn]:px-3 max-[375px]:[&_.btn]:text-[13px]">
          {mint && <BuyButton size="hero" />}
          <a className={mint ? link : "btn primary"} href="#how-it-works">How it works <ArrowDown size={16} /></a>
          {!mint && <Link className="btn" href="/#coins">Explore coins <ArrowRight size={16} /></Link>}
        </div>
        {mint && <div className="mt-5"><CopyAddress address={mint} /></div>}
      </PageHero>
      <div className="wrap space-y-12 pt-9 sm:space-y-16 sm:pt-12">
        {(mint || DEMO) && <MarketOverview />}
        <HowItWorks mint={mint} />
      </div>
    </>
  );
}
