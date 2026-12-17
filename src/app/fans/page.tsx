import type { Metadata } from "next";
import { share } from "@/lib/og";
import FanCard from "@/components/FanCard";

const description = "Explore all five Fan Card tiers, eight badges and the AI Wars 2027 holder roster.";

export const metadata: Metadata = {
  title: "Fan Card",
  description,
  ...share("2027 Fan Card | AI Wars 2027", description),
};

export default function FansPage() {
  return <FanCard />;
}
