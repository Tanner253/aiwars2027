"use client";
import PageHero from "@/components/PageHero";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <PageHero kicker="Something went wrong" title="Couldn’t load this page" subtitle="Check your connection and try again.">
      <button type="button" onClick={reset} className="btn primary mt-8">Try again</button>
    </PageHero>
  );
}
