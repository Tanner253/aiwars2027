import Link from "next/link";
import { SITE } from "@/config/site";
import Badge from "./Badge";
import { SOCIAL_ICONS } from "./icons";
import { Wrap } from "./ui";

export default function Footer() {
  const socials = SITE.socials.filter((s) => s.href);
  return (
    <footer className="ruled-dark relative overflow-hidden border-t border-edge bg-night-2 text-snow">
      <div aria-hidden="true" className="h-1.5 bg-royal" />
      <Wrap className="relative space-y-6 pb-[calc(env(safe-area-inset-bottom)+2rem)] pt-10 text-sm text-fog">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Badge size={44} />
            <div className="font-display text-2xl font-black tracking-[-0.01em] text-snow">
              ${SITE.ticker} <span className="text-sky">/</span> {SITE.name}
            </div>
          </div>
          {socials.length > 0 && (
            <div className="flex gap-3 text-xl text-snow">
              {socials.map((s) => {
                const Icon = SOCIAL_ICONS[s.label];
                return (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="flex h-10 w-10 items-center justify-center rounded-md border border-edge hover:border-sky hover:text-sky"
                  >
                    {Icon ? <Icon /> : s.label}
                  </a>
                );
              })}
            </div>
          )}
        </div>
        <p className="max-w-4xl">
          {SITE.name} (${SITE.ticker}) is an independent memecoin project. It is not affiliated with, endorsed by, or
          associated with any AI lab or company named here, any AI model, the Text Arena leaderboard, or Polymarket. Lab,
          model and event names are used only to identify what the coins are about. Memecoins are highly speculative and can go to zero; nothing here is financial
          advice. Odds are live prices from{" "}
          <a href="https://polymarket.com" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-sky">
            Polymarket
          </a>
          , not predictions by this site.
        </p>
        <Link href="/credits/" className="inline-block font-narrow text-base font-bold uppercase tracking-[0.1em] text-sky hover:text-snow">
          Data &amp; credits →
        </Link>
        <div aria-hidden="true" className="dashes ml-2 !h-2 w-64 max-w-full" />
      </Wrap>
      <div
        aria-hidden="true"
        className="pointer-events-none select-none whitespace-nowrap text-center font-display text-[clamp(80px,19vw,280px)] font-black leading-[0.78] tracking-[-0.01em] text-transparent [-webkit-text-stroke:2px_rgb(109_53_255/0.22)]"
      >
        AI WARS
      </div>
    </footer>
  );
}
