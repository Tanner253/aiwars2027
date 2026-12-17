import type { Metadata } from "next";
import { share } from "@/lib/og";
import TeamsView from "@/components/TeamsView";

const description = "Explore every lab coin by market cap, 24h moves, volume and Polymarket odds of holding the #1 model.";

export const metadata: Metadata = {
  title: "The Labs",
  description,
  ...share("The Labs | AI Wars 2027", description),
};

export default function LabsPage() {
  return <TeamsView />;
}
