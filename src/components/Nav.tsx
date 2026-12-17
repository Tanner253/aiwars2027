"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE } from "@/config/site";
import Badge from "./Badge";
import BuyButton from "./BuyButton";
import { useGame } from "./game/GameProvider";
import { IconBallot, IconChip, IconCoin, IconFlag, IconHome, IconStack, IconUsers, SOCIAL_ICONS } from "./icons";

export const LINKS = [
  { href: "/", label: "Home", short: "Home", Icon: IconHome },
  { href: "/aiwars/", label: `$${SITE.ticker}`, short: `$${SITE.ticker}`, Icon: IconCoin },
  { href: "/labs/", label: "Labs", short: "Labs", Icon: IconUsers },
  { href: "/models/", label: "Models", short: "Models", Icon: IconChip },
  { href: "/race/", label: "The Race", short: "Race", Icon: IconFlag },
  { href: "/fans/", label: "Fan Card", short: "Fans", Icon: IconBallot },
];

const norm = (p: string) => p.replace(/\/+$/, "") || "/";

// Opens the Scale Up game. It floats over the page and stays open across navigation.
function PlayButton({ compact = false }: { compact?: boolean }) {
  const { view, toggle } = useGame();
  const open = view === "open";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={open}
      aria-label={compact ? "Play Scale Up" : undefined}
      className={`flex rounded-md items-center border px-3 py-1.5 transition ${
        open ? "border-royal bg-royal text-snow" : "border-line/50 bg-plate text-snow hover:border-sky"
      }`}
    >
      <span className="flex items-center gap-2 whitespace-nowrap font-narrow text-[15px] font-bold uppercase tracking-[0.08em]">
        <IconStack className="text-[18px] text-sky" />
        {!compact && <span>Scale Up</span>}
      </span>
    </button>
  );
}

export default function Nav() {
  const path = norm(usePathname() ?? "/");
  const socials = SITE.socials.filter((s) => s.href);
  return (
    <>
      <header className="sticky top-0 z-40 h-[68px] border-b border-edge bg-night/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <Badge size={42} />
            <span className="flex items-center gap-2 leading-none">
              <span className="font-display text-[22px] tracking-[-0.01em] sm:text-[25px]">AI Wars</span>
              <span className="rounded bg-royal px-1.5 py-0.5 font-display text-[15px] font-black sm:text-[17px]">
                <span className="inline-block">2027</span>
              </span>
            </span>
          </Link>
          <nav aria-label="Main" className="ml-auto hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => {
              const active = path === norm(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-md whitespace-nowrap px-3 py-1.5 transition ${
                    active ? "bg-royal text-snow" : "text-fog hover:bg-plate-2 hover:text-snow"
                  }`}
                >
                  <span className="inline-block font-narrow text-[15px] font-bold uppercase tracking-[0.1em]">{l.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2.5 lg:ml-2">
            {socials.map((s) => {
              const Icon = SOCIAL_ICONS[s.label];
              return (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-edge bg-plate text-lg hover:border-royal hover:bg-royal"
                >
                  {Icon ? <Icon /> : s.label}
                </a>
              );
            })}
            <div className="hidden sm:block">
              <PlayButton />
            </div>
            <div className="sm:hidden">
              <PlayButton compact />
            </div>
            <div className="hidden xl:block">
              <BuyButton size="sm" />
            </div>
          </div>
        </div>
      </header>

      <nav aria-label="Sections" className="sticky top-[68px] z-30 grid grid-cols-6 border-b border-edge bg-night/95 backdrop-blur-md lg:hidden">
        {LINKS.map((l) => {
          const active = path === norm(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-1 px-px font-narrow text-[12px] font-bold uppercase tracking-[0.06em] ${
                active ? "bg-royal text-snow" : "text-fog"
              }`}
            >
              <l.Icon className="text-[19px]" />
              <span className="max-w-full truncate">{l.short}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
