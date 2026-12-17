import type { Metadata } from "next";
import { share } from "@/lib/og";
import TeamsView from "@/components/TeamsView";

const description = "Every lab coin, ranked: market cap, 24h moves, volume and live Polymarket odds of holding the #1 model.";

export const metadata: Metadata = {
  title: "The Labs",
  description,
  ...share("The Labs | AI Wars 2027", description),
};

export default function LabsPage() {
  return <TeamsView />;
}
