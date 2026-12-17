"use client";

import { ArrowUpRight, Flame } from "lucide-react";
import { SITE } from "@/config/site";
import { fmtCompact, fmtNum, timeAgo } from "@/lib/format";
import { DEMO } from "@/lib/market";
import { useMarket } from "@/lib/market-context";
import { useNow } from "@/lib/useNow";
import "./burns.css";

const source: Record<string, string> = {
  candidates: "Lab coin fees",
  main: `$${SITE.ticker} fees`,
  holdings: `Held $${SITE.ticker}`,
};

// The latest burns, newest first, each linked to its transaction.
export default function BurnFeed({ limit = 8 }: { limit?: number }) {
  const { stats, mints, loaded } = useMarket();
  const now = useNow(30_000);
  const burns = (stats?.burnLog ?? []).slice(0, limit);
  return (
    <div className="burn-feed">
      <h3 className="eyebrow"><span className="feed-dot" />Recent burns</h3>
      {burns.length ? (
        <ol>
          {burns.map((b) => (
            <li key={b.signature + b.at}>
              <Flame size={18} aria-hidden="true" />
              <div>
                <strong title={`${fmtNum(b.amount)} $${SITE.ticker}`}>{fmtCompact(b.amount)} <small>${SITE.ticker}</small></strong>
                <span>{source[b.coin] ?? "Burn"} · {now === null ? "—" : timeAgo(b.at, now)}</span>
              </div>
              {!DEMO ? (
                <a href={`https://solscan.io/tx/${b.signature}`} target="_blank" rel="noopener noreferrer" aria-label="View the burn on Solscan">
                  Tx <ArrowUpRight size={14} />
                </a>
              ) : <span className="tx">Tx</span>}
            </li>
          ))}
        </ol>
      ) : (
        <div className="feed-empty">
          <Flame size={34} aria-hidden="true" />
          <p>{!loaded ? "Loading burns…" : mints.main ? "No burns yet. The first one shows up here, with its transaction." : "Burns show up here, live, as soon as the coins launch."}</p>
        </div>
      )}
    </div>
  );
}
