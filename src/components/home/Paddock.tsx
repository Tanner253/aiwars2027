"use client";

import Link from "next/link";
import { ArrowRight, ChevronRight, Gamepad2, Flame, IdCard } from "lucide-react";
import { fmtCompact, fmtUsdShort } from "@/lib/format";
import { MAIN_KEY } from "@/lib/market";
import { useMarket } from "@/lib/market-context";
import { SITE, VOTER_CARD } from "@/config/site";
import { TEAMS } from "@/config/candidates";
import { useGame } from "../game/GameProvider";
import { CycleTimer } from "../Countdown";

export default function Paddock() {
  const { mints, stats, markets } = useMarket();
  const game = useGame();
  const live = mints.main;
  const market = markets[MAIN_KEY];
  return (
    <section className="extras">
      <Link className="panel main-coin" href="/aiwars/">
        <div className="eyebrow"><Flame color="var(--accent)" size={18} /> Burn tracker</div>
        <h2 className="font-display">{stats ? fmtCompact(stats.totalBurned) + " burned" : "$" + SITE.ticker}</h2>
        <p>{live ? "Market cap " + fmtUsdShort(market?.marketCap) : `A share of creator fees from all ${TEAMS.length + 1} coins will fund $AIWARS burns.`}</p>
        <span className="text-link">{stats?.nextCycleAt ? <>Next burn cycle <CycleTimer next={stats.nextCycleAt} intervalMs={stats.cycleIntervalMs}/></> : "How burns work"} <ArrowRight size={15}/></span>
      </Link>
      <button type="button" className="panel" onClick={game.toggle}>
        <Gamepad2 size={24}/>
        <div><h3 className="font-display">Scale Up</h3><p>Pick a lab and stack its compute racks.</p></div>
        <ChevronRight size={18} />
      </button>
      <Link className="panel" href="/fans/">
        <IdCard size={24}/>
        <div><h3 className="font-display">Fan Card</h3><p>{VOTER_CARD.enabled ? "Look up your holder rank and badges." : "Preview holder tiers and badges."}</p></div>
        <ChevronRight size={18}/>
      </Link>
    </section>
  );
}
