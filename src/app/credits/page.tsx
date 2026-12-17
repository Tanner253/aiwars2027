import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import PageHero from "@/components/PageHero";
import { SITE } from "@/config/site";
import { share } from "@/lib/og";
import Sources from "./Sources";

const description = "Where the race odds, checkpoint results, token prices and burn totals come from.";

export const metadata: Metadata = {
  title: "Data & credits",
  description,
  ...share(`Data & credits | ${SITE.name}`, description),
};

const heading = "font-display mb-5 w-fit text-[clamp(30px,3vw,42px)] leading-tight";

export default function CreditsPage() {
  return (
    <>
      <PageHero kicker="About the project" title="Data & credits" subtitle={description} />
      <div className="wrap grid items-start gap-10 pt-9 sm:pt-12 lg:grid-cols-[2fr_1fr] lg:gap-7">
        <section aria-labelledby="data-sources">
          <h2 className={heading} id="data-sources">Data sources</h2>
          <Sources />
        </section>
        <section aria-labelledby="credits">
          <h2 className={heading} id="credits">Credits</h2>
          <div className="panel divide-y divide-edge text-sm leading-relaxed text-fog">
            <div className="p-5 sm:p-6">
              <h3 className="mb-1.5 text-base font-semibold text-snow">Design &amp; games</h3>
              <p>The race artwork, fan badges, Pick’em and Scale Up were created for {SITE.name}.</p>
            </div>
            <a href="https://fonts.google.com/" target="_blank" rel="noopener noreferrer" className="group block p-5 sm:p-6">
              <h3 className="mb-1.5 flex items-center justify-between gap-2 text-base font-semibold text-snow transition-colors group-hover:text-[var(--accent)]">
                Google Fonts <ArrowUpRight size={17} />
              </h3>
              <p>Anton, Barlow Condensed, Geist and JetBrains Mono, under the SIL Open Font License.</p>
            </a>
            <a href="https://lucide.dev/license" target="_blank" rel="noopener noreferrer" className="group block p-5 sm:p-6">
              <h3 className="flex items-center justify-between gap-2 text-base font-semibold text-snow transition-colors group-hover:text-[var(--accent)]">
                Lucide icons <ArrowUpRight size={17} />
              </h3>
            </a>
          </div>
        </section>
      </div>
    </>
  );
}
