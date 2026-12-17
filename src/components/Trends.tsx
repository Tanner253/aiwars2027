"use client";

import { useEffect, useId, useState } from "react";
import { SITE } from "@/config/site";
import { fmtOdds } from "@/lib/format";
import { useMarket } from "@/lib/market-context";

type Point = [number, number];
export type History = Record<string, Point[]>;

export function useTrends() {
  const { oddsEvent } = useMarket();
  const [data, setData] = useState<{ slug: string; history: History } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function update() {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/trends/", { signal: controller.signal });
        const next = res.ok && await res.json();
        if (next?.history) setData(next);
      } catch { /* Current odds are independent of the trend feed. */ }
    }
    update();
    const timer = setInterval(update, SITE.oddsRefreshMs);
    document.addEventListener("visibilitychange", update);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return data && data.slug === oddsEvent?.slug ? data.history : {};
}

export function Trend({ points, detailed = false }: { points?: Point[]; detailed?: boolean }) {
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  if (!points || points.length < 2) {
    return <span className="text-xs text-fog" aria-label="Trend unavailable">{detailed ? "History unavailable" : "—"}</span>;
  }
  const first = points[0], last = points[points.length - 1];
  const values = points.map(p => p[1]);
  const min = Math.min(...values), max = Math.max(...values);
  const line = last[1] === first[1] ? "#848995" : last[1] > first[1] ? "var(--color-up)" : "var(--color-down)";
  const w = detailed ? 430 : 104, h = detailed ? 120 : 34;
  const x = (t: number) => 2 + (w - 4) * (t - first[0]) / (last[0] - first[0]);
  const y = (v: number) => min === max ? h / 2 : 3 + (h - 6) * (max - v) / (max - min);
  const coords = points.map(([t,p]) => x(t).toFixed(2) + "," + y(p).toFixed(2)).join(" ");
  const focus = points[active ?? -1] ?? last;
  const label = (p: Point) => new Date(p[0]*1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  return (
    <span className={detailed ? "trend large-trend" : "trend"}>
      {detailed && <span className="trend-legend"><span>{label(focus)}</span> <strong>{fmtOdds(focus[1])}</strong></span>}
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img"
        aria-label={`Odds from ${fmtOdds(first[1])} to ${fmtOdds(last[1])}`}
        onPointerMove={detailed ? e => {
          const rect = e.currentTarget.getBoundingClientRect();
          const at = (e.clientX - rect.left) / rect.width * w;
          setActive(points.reduce((closest, p, i) => Math.abs(x(p[0])-at) < Math.abs(x(points[closest][0])-at) ? i : closest, 0));
        } : undefined}
        onPointerLeave={detailed ? () => setActive(null) : undefined}>
        <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor={line} stopOpacity=".24" /><stop offset="1" stopColor={line} stopOpacity="0"/>
        </linearGradient></defs>
        <polygon points={`2,${h} ${coords} ${w-2},${h}`} fill={`url(#${id})`} />
        <polyline points={coords} fill="none" stroke={line} strokeWidth={detailed ? 2 : 1.6} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {detailed && <><line x1={x(focus[0])} x2={x(focus[0])} y1={0} y2={h} stroke="#ffffff70" strokeDasharray="3 4"/><circle cx={x(focus[0])} cy={y(focus[1])} r="4" fill={line}/></>}
      </svg>
      {detailed && <input type="range" aria-label="Explore historical odds" className="sr-only focus:not-sr-only" min={0} max={points.length-1}
        value={active ?? points.length-1} onChange={e => setActive(Number(e.target.value))} aria-valuetext={label(focus) + " " + fmtOdds(focus[1])} />}
    </span>
  );
}
