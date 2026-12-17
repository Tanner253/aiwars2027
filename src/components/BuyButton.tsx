"use client";

import { ArrowUpRight } from "lucide-react";
import { SITE, pumpUrl } from "@/config/site";
import { useMarket } from "@/lib/market-context";

export default function BuyButton({ mint, ticker = SITE.ticker, size = "lg", className = "" }: {
  mint?: string; ticker?: string; size?: "sm" | "lg" | "hero"; className?: string;
}) {
  const { mints } = useMarket();
  const address = mint ?? mints.main;
  if (!address) return <span className="eyebrow">${ticker} · Soon</span>;
  return (
    <a href={pumpUrl(address)} target="_blank" rel="noopener noreferrer" className={`btn primary ${size === "sm" ? "compact" : ""} ${className}`}>
      Buy ${ticker} on pump.fun <ArrowUpRight size={17} />
    </a>
  );
}
