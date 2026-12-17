"use client";

import Link from "next/link";
import { ANNOUNCEMENT, SITE } from "@/config/site";
import { useMarket } from "@/lib/market-context";
import BuyButton from "../BuyButton";

export function Announcement() {
  if (!ANNOUNCEMENT) return null;
  const { tag, title, text, ctas } = ANNOUNCEMENT;
  return (
    <section className="panel mt-6 flex flex-wrap items-center justify-between gap-5 p-6">
      <div>
        <p className="eyebrow mb-2 text-sky">{tag}</p>
        <h2 className="text-lg font-semibold">{title}</h2>
        {text && <p className="mt-1 text-sm text-fog">{text}</p>}
      </div>
      <div className="flex flex-wrap gap-3">
        {ctas?.map(c => c.href.startsWith("/") ?
          <Link className="btn" key={c.href} href={c.href}>{c.label}</Link> :
          <a className="btn" key={c.href} href={c.href} target="_blank" rel="noopener noreferrer">{c.label} ↗</a>)}
      </div>
    </section>
  );
}

export function BuyBand() {
  const { mints } = useMarket();
  if (!mints.main) return null;
  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
      <Link href="/aiwars/" className="text-link">View ${SITE.ticker} contract and supply →</Link>
      <BuyButton />
    </div>
  );
}
