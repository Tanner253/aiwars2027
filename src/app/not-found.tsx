import Link from "next/link";
import PageHero from "@/components/PageHero";

export default function NotFound() {
  return (
    <PageHero kicker="Error 404" title="Page not found" subtitle="This link may be out of date.">
      <Link href="/" className="btn primary mt-8">Back to the race</Link>
    </PageHero>
  );
}
