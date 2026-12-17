import type { Metadata } from "next";
import { share } from "@/lib/og";
import RoadView from "@/components/RoadView";

const description = "The road to the 2027 crown: every leaderboard checkpoint, who held #1, the calendar, and your Pick'em for the top two labs.";

export const metadata: Metadata = {
  title: "The Race",
  description,
  ...share("The Race | AI Wars 2027", description),
};

export default function RacePage() {
  return <RoadView />;
}
