import Link from "next/link";
import PageHero from "@/components/PageHero";

export default function NotFound() {
  return (
    <PageHero variant="cobalt" kicker="Error 404" title="Airball." subtitle="No rim, no net: this page wasn't found.">
      <Link
        href="/"
        className="mt-8 inline-block rounded-md bg-royal px-6 py-3 font-narrow text-lg font-bold uppercase tracking-[0.06em] text-snow shadow-hard hover:-translate-y-0.5"
      >
        Back to the field →
      </Link>
    </PageHero>
  );
}
