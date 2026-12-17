import type { Metadata } from "next";
import { Suspense } from "react";
import { share } from "@/lib/og";
import CompareView from "@/components/CompareView";

const description = "Compare two labs’ odds of finishing first on Text Arena, with daily changes and a week of Polymarket odds.";

export const metadata: Metadata = {
  title: "Head to head",
  description,
  ...share("Head to head | AI Wars 2027", description),
};

export default function ComparePage() {
  return (
    <Suspense fallback={<div className="wrap py-16 text-fog" role="status">Loading comparison…</div>}>
      <CompareView />
    </Suspense>
  );
}
