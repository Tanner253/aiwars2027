"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Box, Flame, Gamepad2, Menu, X } from "lucide-react";
import { fmtCompact } from "@/lib/format";
import { useMarket } from "@/lib/market-context";
import { SITE } from "@/config/site";
import { Wordmark } from "./Brand";
import { useGame } from "./game/GameProvider";

const links = [
  ["/", "Arcade"], ["/leaderboards/", "Leaderboards"], ["/labs/", "Labs"], ["/models/", "Compare"],
  ["/race/", "The Race"], ["/fans/", "Fan Card"],
];
const norm = (p: string) => p.replace(/\/+$/, "") || "/";

export default function Nav() {
  const path = norm(usePathname());
  const { view, toggle } = useGame();
  const burned = useMarket().stats?.totalBurned ?? 0;
  const [menu, setMenu] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLElement>(null);
  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e.target instanceof Node && !root.current?.contains(e.target)) setMenu(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        opener.current?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
      document.removeEventListener("keydown", key);
    };
  }, [menu]);
  function sections() {
    return links.map(([href, name]) =>
      <Link key={href} href={href} aria-current={norm(href) === path ? "page" : undefined} onClick={() => setMenu(false)}>{name}</Link>
    );
  }
  return (
    <header ref={root} className={path === "/" ? "site-nav home-nav" : "site-nav"}>
      <div className="wrap nav-inner">
        <Link href="/" aria-label="AI Wars 2027 home" onClick={() => setMenu(false)}><Wordmark /></Link>
        <nav className="nav-links" aria-label="Main">{sections()}</nav>
        <div className="nav-actions">
          {burned > 0 && <Link href="/#burns" className="burn-chip" title="$AIWARS burned so far" onClick={() => setMenu(false)}><Flame size={16} />{fmtCompact(burned)}<span> burned</span></Link>}
          {path==="/" ? <a href="#coins" className="btn play-btn coin-link" aria-label="View coins" onClick={()=>setMenu(false)}><Box size={18}/><span>Coin gallery</span></a> : <button type="button" className="btn play-btn" onClick={() => {setMenu(false); toggle()}} aria-label="Play Scale Up" aria-pressed={view === "open"}>
            <Gamepad2 size={19} /><span>Scale Up</span>
          </button>}
          <Link className="btn primary" href="/aiwars/" aria-current={path === "/aiwars" ? "page" : undefined} onClick={() => setMenu(false)}>
            ${SITE.ticker} <ArrowUpRight size={17} />
          </Link>
          <button type="button" ref={opener} className="menu-btn" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="mobile-nav" onClick={() => setMenu(!menu)}>
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <nav className="mobile-nav" id="mobile-nav" aria-label="Mobile" hidden={!menu}>
        <div className="wrap">{sections()}<Link href="/credits/" onClick={() => setMenu(false)}>Data &amp; credits</Link></div>
      </nav>
    </header>
  );
}
