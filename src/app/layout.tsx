import type { Metadata, Viewport } from "next";
import BurnCelebration from "@/components/BurnCelebration";
import Footer from "@/components/Footer";
import { GameProvider } from "@/components/game/GameProvider";
import Nav from "@/components/Nav";
import { SITE } from "@/config/site";
import { DEMO } from "@/lib/market";
import { MarketProvider } from "@/lib/market-context";
import { share } from "@/lib/og";
import "@fontsource/anton/latin.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource-variable/geist";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import "./shell.css";
import "./lab-shared.css";

const description = "Follow the race for the #1 AI model on Text Arena. Compare Polymarket odds, pick your top two labs and track the $AIWARS burn on Solana.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : SITE.url),
  title: { default: `${SITE.name} | $${SITE.ticker}`, template: `%s | ${SITE.name}` },
  description,
  ...share(`${SITE.name} | $${SITE.ticker}`, description),
};

export const viewport: Viewport = { themeColor: "#080918", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <a className="skip" href="#content">Skip to content</a>
        <MarketProvider>
          <GameProvider>
            {DEMO && <div className="bg-royal p-2 text-center text-sm font-semibold text-night">Preview mode · Simulated token data</div>}
            <Nav />
            <main id="content">{children}</main>
            <Footer />
            <BurnCelebration />
          </GameProvider>
        </MarketProvider>
      </body>
    </html>
  );
}
