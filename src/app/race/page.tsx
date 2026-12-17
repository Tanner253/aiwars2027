import type { Metadata } from "next";
import { share } from "@/lib/og";
import RoadView from "@/components/RoadView";

const description = "Follow every Text Arena checkpoint, save race dates to your calendar, and predict the top two AI labs for the 2027 crown.";

export const metadata: Metadata = {
  title: "The Race",
  description,
  ...share("The Race | AI Wars 2027", description),
};

export default function RacePage() {
  return <RoadView />;
}
