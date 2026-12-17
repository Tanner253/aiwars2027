"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowRight, CircleHelp, Crosshair, Flag, Flame, Trophy } from "lucide-react";
import { TEAMS } from "@/config/candidates";
import { EVENTS } from "@/config/race";
import { SITE } from "@/config/site";
import { Stripes } from "../Brand";
import Modal from "../Modal";
import Medallion from "../arena/Medallion";

const guide = [
  { Icon: Flag, title: "Follow the standings", body: `Polymarket prices show each lab’s chance of holding the #1 spot at the next checkpoint. Text Arena scores decide the result at noon ET. There are ${EVENTS.length} checkpoints in the race.` },
  { Icon: Trophy, title: "Pick the top two", body: "Choose your finalists and the lab you think will take first place on December 31, 2027. Share your picks with friends for free. No wallet required." },
  { Icon: Flame, title: "Track the burn", body: `Each lab has a Solana memecoin. Once the coins launch, a share of creator fees from the lab coins and the main coin will fund $${SITE.ticker} burns.` },
];

export default function Hero() {
  const [guideOpen, setGuideOpen] = useState(false);
  return (
    <section className="race-hero">
      <div className="race-hero-art">
        <Image src="/duel.webp" alt="" fill preload unoptimized />
      </div>
      <Medallion />
      <div className="wrap">
        <div className="eyebrow section-tag"><Stripes />The on-chain AI race</div>
        <h1 className="font-display">AI Wars <span>2027</span></h1>
        <p>{TEAMS.length === 5 ? "Five" : TEAMS.length} labs are racing to build the world’s #1 AI model. Track live odds and pick who takes the crown.</p>
        <div className="race-hero-buttons">
          <Link className="btn primary" href="/race/?view=pickem"><Crosshair size={18} />Make your picks</Link>
          <button type="button" className="btn guide" onClick={() => setGuideOpen(true)}><CircleHelp size={18} />How it works</button>
        </div>
      </div>
      {guideOpen && (
        <Modal label="How AI Wars works" onClose={() => setGuideOpen(false)}>
          <div className="eyebrow section-tag"><Stripes />AI Wars 2027</div>
          <h2 className="font-display mt-4 text-4xl">How it works</h2>
          <ol className="my-6 grid gap-5">
            {guide.map(({ Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <Icon className="mt-0.5 shrink-0 text-royal" size={21} />
                <div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm leading-relaxed text-fog">{body}</p></div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-4">
            <Link className="btn primary" href="/race/" onClick={() => setGuideOpen(false)}>Explore the race <ArrowRight size={16} /></Link>
            <Link className="text-link" href="/aiwars/#how-it-works" onClick={() => setGuideOpen(false)}>How burns work <ArrowRight size={15}/></Link>
          </div>
        </Modal>
      )}
    </section>
  );
}
