"use client";

import Link from "next/link";
import { ChevronRight, Gamepad2, IdCard } from "lucide-react";
import { VOTER_CARD } from "@/config/site";
import { useGame } from "../game/GameProvider";

export default function Paddock() {
  const game = useGame();
  return (
    <section className="extras">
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
