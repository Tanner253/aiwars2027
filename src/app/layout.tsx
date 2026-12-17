import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Geist, JetBrains_Mono, Saira_Condensed } from "next/font/google";
import BurnCelebration from "@/components/BurnCelebration";
import Footer from "@/components/Footer";
import { GameProvider } from "@/components/game/GameProvider";
import Nav from "@/components/Nav";
import Splash from "@/components/Splash";
import { SITE } from "@/config/site";
import { DEMO } from "@/lib/market";
import { MarketProvider } from "@/lib/market-context";
import { share } from "@/lib/og";
import { ENTERED_SCRIPT } from "@/lib/splash";
import "./globals.css";

const display = Chakra_Petch({ subsets: ["latin"], weight: ["600", "700"], variable: "--ff-display" });
const narrow = Saira_Condensed({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--ff-narrow" });
const sans = Geist({ subsets: ["latin"], variable: "--ff-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--ff-mono" });

const description = `The AI race on-chain. One memecoin per frontier lab, all feeding $${SITE.ticker} on the road to the ${SITE.gameName}. Exclusively on pump.fun.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} | $${SITE.ticker}`, template: `%s | ${SITE.name}` },
  description,
  ...share(`${SITE.name} | $${SITE.ticker}`, description),
};

export const viewport: Viewport = { themeColor: "#07060b", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ENTERED_SCRIPT }} />
      </head>
      <body className={`${display.variable} ${narrow.variable} ${sans.variable} ${mono.variable} font-sans antialiased`}>
        <MarketProvider>
          <GameProvider>
            {DEMO && (
              <div className="border-b-2 border-edge bg-royal px-4 py-1.5 text-center font-narrow text-sm font-bold uppercase tracking-[0.08em] text-snow">
                Preview mode · demo numbers, not real market data
              </div>
            )}
            <Nav />
            <main className="pb-16">{children}</main>
            <Footer />
            <BurnCelebration />
            <Splash />
          </GameProvider>
        </MarketProvider>
      </body>
    </html>
  );
}
