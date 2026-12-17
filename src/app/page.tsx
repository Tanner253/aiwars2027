import { Announcement, BuyBand } from "@/components/home/Bands";
import Checkpoint from "@/components/Checkpoint";
import BurnEngine from "@/components/burns/BurnEngine";
import Hero from "@/components/home/Hero";
import Paddock from "@/components/home/Paddock";
import Standings from "@/components/home/Standings";
import Matchup from "@/components/home/Matchup";
import "./home.css";

export default function Home() {
  return (
    <>
      <Hero />
      <div className="wrap">
        <BurnEngine />
        <Announcement />
        <div className="overview">
          <Standings />
          <aside><Checkpoint /><Matchup /></aside>
        </div>
        <Paddock />
        <BuyBand />
      </div>
    </>
  );
}
