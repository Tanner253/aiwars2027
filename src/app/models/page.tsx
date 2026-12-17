import type { Metadata } from "next";
import { share } from "@/lib/og";
import PlayersView from "@/components/PlayersView";

const description = "Every model coin, paired to its lab's coin: market cap, 24h moves and volume.";

export const metadata: Metadata = {
  title: "The Models",
  description,
  ...share("The Models | AI Wars 2027", description),
};

export default function ModelsPage() {
  return <PlayersView />;
}
