import Link from "next/link";
import { ANNOUNCEMENT, SITE } from "@/config/site";
import BuyButton from "../BuyButton";
import { Note, Wrap } from "../ui";

// Full-width "Buy $MADNESS on pump.fun" band: the last word on the home page.
export function BuyBand() {
  return (
    <section className="relative -mb-16 overflow-hidden border-t border-edge bg-royal py-14">
      <div aria-hidden="true" className="ruled-dark absolute inset-0" />
      <div aria-hidden="true" className="absolute -left-10 top-0 h-full w-24 -skew-x-[18deg] bg-royal-2" />
      <div aria-hidden="true" className="absolute -right-10 top-0 h-full w-24 -skew-x-[18deg] bg-royal-2" />
      <Wrap className="relative flex flex-col items-center gap-4 text-center">
        <h2 className="font-display text-[clamp(40px,7vw,88px)] font-black leading-[0.9] tracking-[-0.01em]">
          Fill out your bracket.
          <br />
          Hold ${SITE.ticker}.
        </h2>
        <BuyButton size="hero" className="!border-snow bg-snow !text-night" />
        <Note className="text-lg" color="var(--color-snow)">
          one champion · every trade burns
        </Note>
      </Wrap>
    </section>
  );
}

// Optional promo band (giveaways, the Pick'em game). Configured in config/site.ts.
export function Announcement() {
  if (!ANNOUNCEMENT) return null;
  const { tag, title, text, ctas = [] } = ANNOUNCEMENT;
  return (
    <section className="relative overflow-hidden border-y border-edge bg-royal-2 py-12 text-snow">
      <div aria-hidden="true" className="ruled-dark absolute inset-0" />
      <Wrap className="relative flex flex-col items-start gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-3xl">
          <span className="inline-block -skew-x-12 bg-snow px-3 py-0.5 font-narrow text-sm font-bold uppercase tracking-[0.1em] text-night"><span className="inline-block skew-x-12">{tag}</span></span>
          <h2 className="mt-3 font-display text-[clamp(30px,4.4vw,54px)] font-black leading-[0.95] tracking-[-0.01em]">{title}</h2>
          {text && <p className="mt-2 text-lg text-snow/85">{text}</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          {ctas.map((c) => {
            const cls =
              "whitespace-nowrap -skew-x-12 border border-snow/70 px-6 py-3 font-narrow text-lg font-black uppercase tracking-[0.06em] text-snow transition hover:bg-snow hover:text-night";
            return c.href.startsWith("/") ? (
              <Link key={c.href} href={c.href} className={cls}>
                <span className="inline-block skew-x-12">{c.label}</span>
              </Link>
            ) : (
              <a key={c.href} href={c.href} target="_blank" rel="noopener noreferrer" className={cls}>
                <span className="inline-block skew-x-12">{c.label} ↗</span>
              </a>
            );
          })}
        </div>
      </Wrap>
    </section>
  );
}
