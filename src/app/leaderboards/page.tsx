import type { Metadata } from "next";
import { Suspense } from "react";
import { share } from "@/lib/og";
import Hall from "@/components/scores/Hall";

const description="Compete for the highest verified scores in Overdrive and Scale Up. Check today’s rankings and all-time personal bests.";
export const metadata:Metadata={title:"Arcade leaderboards",description,...share("Arcade leaderboards | AI Wars 2027",description)};

export default function Leaderboards(){
  return <Suspense fallback={<div role="status" className="wrap py-16">Loading scores…</div>}><Hall/></Suspense>;
}
