import type { Metadata } from "next";
import { share } from "@/lib/og";
import RoadView from "@/components/RoadView";

const description = "The road to the Final Four: who's still alive, the tournament calendar, and your Pick'em for both finalists and the national champion.";

export const metadata: Metadata = {
  title: "The Road",
  description,
  ...share("The Road | March Madness 2027", description),
};

export default function RoadPage() {
  return <RoadView />;
}
