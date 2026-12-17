import Link from "next/link";
import { SITE } from "@/config/site";
import { Wordmark } from "./Brand";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <Link href="/" aria-label="AI Wars 2027 home"><Wordmark /></Link>
          <nav className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium" aria-label="Footer">
            <Link href="/aiwars/">${SITE.ticker}</Link>
            <Link href="/aiwars/#how-it-works">How it works</Link>
            <Link href="/race/?view=pickem">Make your picks</Link>
            <Link href="/credits/">Data &amp; credits</Link>
            {SITE.socials.filter(s => s.href).map(s => <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer">{s.label} ↗</a>)}
          </nav>
        </div>
        <p>{SITE.name} is an independent memecoin project with no affiliation to any AI lab, model, Text Arena or Polymarket.
          Odds reflect Polymarket prices. Memecoins are speculative and can lose all value. Nothing here is financial advice.</p>
      </div>
    </footer>
  );
}
