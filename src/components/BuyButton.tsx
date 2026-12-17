"use client";

import { SITE, pumpUrl } from "@/config/site";
import { useMarket } from "@/lib/market-context";

// Rounded plates with the neon edge.
const SIZES = {
  sm: "px-3.5 py-1.5 text-[15px]",
  lg: "px-6 py-3.5 text-lg sm:text-xl shadow-hard",
  hero: "px-8 py-4 text-[clamp(20px,2.6vw,28px)] sm:px-11 sm:py-5 shadow-hard-lg",
};

export default function BuyButton({
  mint: mintProp,
  ticker = SITE.ticker,
  size = "lg",
  className = "",
}: {
  mint?: string;
  ticker?: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const { mints } = useMarket();
  const mint = mintProp ?? mints.main;
  const base = `inline-flex rounded-md items-center justify-center text-center font-narrow font-black uppercase tracking-[0.06em] border border-royal ${SIZES[size]} ${className}`;
  if (!mint) {
    if (size === "sm")
      return (
        <span className={`${base} cursor-default whitespace-nowrap !border-edge bg-plate text-fog !shadow-none`}>
          <span className="inline-block">${ticker} · Soon</span>
        </span>
      );
    return (
      <span className="inline-flex rounded-md border border-dashed border-line/60 bg-plate px-6 py-3">
        <span className="flex flex-col items-start text-left">
          <span className="flex items-center gap-2 font-narrow text-xs font-bold uppercase tracking-[0.14em] text-sky">
            <span aria-hidden="true" className="h-2 w-2 animate-pulse-dot rounded-full bg-sky" />
            Launching soon
          </span>
          <span className="font-display text-xl font-black tracking-[-0.005em] sm:text-2xl">${ticker} on pump.fun</span>
        </span>
      </span>
    );
  }
  return (
    <a href={pumpUrl(mint)} target="_blank" rel="noopener noreferrer" className={`press ${base} ${/\bbg-/.test(className) ? "" : "bg-royal"} text-snow`}>
      <span className="flex items-center gap-2">
        Buy ${ticker} on pump.fun <span aria-hidden="true">↗</span>
      </span>
    </a>
  );
}
