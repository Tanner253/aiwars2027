import type { Metadata } from "next";
import { SITE } from "@/config/site";
import { share } from "@/lib/og";
import BurnTracker from "./BurnTracker";
import "./tracker.css";

const title = `$${SITE.ticker} Burn Tracker`;
const description = `Track the all-time $${SITE.ticker} burn, check remaining supply and verify recent burns on Solscan.`;

export const metadata: Metadata = {
  title,
  description,
  ...share(`${title} | ${SITE.name}`, description),
};

export default function BurnsPage() {
  return <BurnTracker />;
}
