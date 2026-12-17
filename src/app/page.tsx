import { Announcement, BuyBand } from "@/components/home/Bands";
import ConferenceBar from "@/components/home/ConferenceBar";
import EngineSteps from "@/components/home/EngineSteps";
import Hero from "@/components/home/Hero";
import Movers from "@/components/home/Movers";
import Pairing from "@/components/home/Pairing";
import Players from "@/components/home/Players";
import TheField from "@/components/home/TheField";
import Ticker from "@/components/home/Ticker";
import TitleFavorites from "@/components/home/TitleFavorites";

export default function Home() {
  return (
    <>
      <Ticker />
      <Hero />
      <TheField />
      <ConferenceBar />
      <EngineSteps />
      <Movers />
      <Pairing />
      <Announcement />
      <Players />
      <TitleFavorites />
      <BuyBand />
    </>
  );
}
