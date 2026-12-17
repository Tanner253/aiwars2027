import type { Metadata } from "next";
import { share } from "@/lib/og";
import PlayersView from "@/components/PlayersView";

const description = "Every player coin, paired to its team's coin: market cap, 24h moves and volume.";

export const metadata: Metadata = {
  title: "The Players",
  description,
  ...share("The Players | March Madness 2027", description),
};

export default function PlayersPage() {
  return <PlayersView />;
}
