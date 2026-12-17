import type { Metadata } from "next";
import { share } from "@/lib/og";
import MainToken from "@/components/MainToken";
import { SITE } from "@/config/site";

const description = `See how creator fees fund $${SITE.ticker} burns and track the supply, market cap and trading volume after launch.`;

export const metadata: Metadata = {
  title: `$${SITE.ticker}`,
  description,
  ...share(`$${SITE.ticker} | ${SITE.name}`, description),
};

export default function AiwarsPage() {
  return <MainToken />;
}
