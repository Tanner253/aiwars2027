"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { copyText } from "@/lib/copy";
import { useMarket } from "@/lib/market-context";

// The $AIWARS contract address under the start menu: tap it to copy, or buy on pump.fun.
export default function HeroCA() {
  const { mints } = useMarket();
  const ca = mints.main;
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2200);
    return () => clearTimeout(timer);
  }, [state]);
  if (!ca) return null;
  return (
    <div className="hero-ca-wrap">
      <div className="hero-ca">
        <button type="button" className="ca-copy" title="Copy contract address" onClick={async () => setState(await copyText(ca) ? "copied" : "failed")}>
          <b>CA</b>
          <span className="ca-full">{ca}</span>
          <span className="ca-short" aria-hidden="true">{ca.slice(0, 6)}…{ca.slice(-6)}</span>
          <i>{state === "copied" ? <><Check size={15}/>Copied</> : state === "failed" ? "Failed" : <Copy size={15} aria-label="Copy"/>}</i>
        </button>
        <a className="ca-buy" href={`https://pump.fun/coin/${ca}`} target="_blank" rel="noopener noreferrer">Buy<ArrowUpRight size={16}/></a>
      </div>
      <span className="sr-only" aria-live="polite">{state === "copied" ? "Contract address copied" : state === "failed" ? "Copy failed" : ""}</span>
    </div>
  );
}
