"use client";

import { useEffect, useId, useRef, useState } from "react";
import { fmtOdds } from "@/lib/format";
import type { TeamRow } from "@/lib/market-context";
import { useTrends } from "@/components/Trends";

const day = 86400;
const stamp = (seconds: number, mode: "day" | "hour" | "full") =>
  new Date(seconds * 1000).toLocaleString("en-US", {
    timeZone: "America/New_York",
    ...(mode !== "hour" && { month: "short", day: "numeric" }),
    ...(mode !== "day" && { hour: "numeric" }),
    ...(mode === "full" && { minute: "2-digit", timeZoneName: "short" }),
  });

export default function OddsChart({ labs }: { labs: [TeamRow, TeamRow] }) {
  const history = useTrends();
  const id = useId();
  const panel = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  const [days, setDays] = useState(7);
  const [cursor, setCursor] = useState<number | null>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setSeen(true);
        observer.disconnect();
      }
    }, { threshold: .25 });
    observer.observe(panel.current!);
    return () => observer.disconnect();
  }, []);
  const data = labs.map(lab => history[lab.id] ?? []);
  const end = Math.max(...data.map(points => points.at(-1)?.[0] ?? 0));
  const start = end - days * day;
  const series = data.map(points => points.filter(([t]) => t >= start));
  const times = [...new Set(series.flatMap(points => points.map(([t]) => t)))].sort((a,b) => a-b);
  const ceiling = Math.max(...series.flatMap(points => points.map(([,p]) => p)));
  const high = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 1].find(v => v >= ceiling) ?? 1;
  const ready = series.some(points => points.length > 1);
  const index = cursor === null ? times.length - 1 : Math.min(cursor, times.length - 1);
  const at = times[index];
  const x = (t: number) => (t - start) / (end - start);
  const y = (p: number) => 1 - p / high;
  // End-of-series trades can be minutes apart. Show the closest recorded
  // price within ten minutes, leaving larger gaps empty instead of interpolating.
  const selected = series.map(points => points.reduce<[number, number] | undefined>((nearest, point) => (
    Math.abs(point[0]-at) <= 600 && (!nearest || Math.abs(point[0]-at) < Math.abs(nearest[0]-at)) ? point : nearest
  ), undefined));

  return (
    <section ref={panel} aria-labelledby="odds-chart" className="panel duel-history">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="odds-chart" className="font-display">Odds history</h2>
        <div className="duel-range" role="group" aria-label="Chart period">
          {[1,7].map(n => (
            <button key={n} type="button" aria-pressed={n === days}
              onClick={() => { setDays(n); setCursor(null); }}>
              {n === 1 ? "24H" : "7D"}
            </button>
          ))}
        </div>
      </div>
      {!ready ? (
        <p className="py-10 text-center text-sm text-fog">No history available for this period.</p>
      ) : (
        <>
          <div className="duel-legend">
            {labs.map((lab,i) => (
              <span key={lab.id}>
                <i style={{borderColor: lab.stripe}} aria-hidden="true" />
                {lab.name} <strong>{fmtOdds(selected[i]?.[1])}</strong>
              </span>
            ))}
            <time dateTime={new Date(at * 1000).toISOString()}>{stamp(at, "full")}</time>
          </div>
          <div className="duel-plot">
            {[0,1,2,3,4].map(i => (
              <div key={i} className="duel-gridline" style={{top: `${i * 25}%`}}>
                <span>{Number((high * (4 - i) * 25).toFixed(3))}%</span>
              </div>
            ))}
            <svg viewBox="0 0 1000 220" preserveAspectRatio="none" role="img"
              key={`${labs[0].id}-${labs[1].id}-${days}`} className={seen ? "duel-reveal" : undefined}
              aria-label={`${days}-day win odds for ${labs[0].name} (solid line) and ${labs[1].name} (dashed line)`}>
              {series.map((points, i) => {
                if (points.length < 2) return null;
                const coords = points.map(([t,p]) => `${x(t)*1000},${y(p)*220}`).join(" ");
                const first = x(points[0][0])*1000, last = x(points[points.length-1][0])*1000;
                return (
                  <g key={labs[i].id}>
                    <defs>
                      <linearGradient id={`${id}-fill-${i}`} x1="0" x2="0" y1="0" y2="1">
                        <stop stopColor={labs[i].stripe} stopOpacity=".14"/>
                        <stop offset="1" stopColor={labs[i].stripe} stopOpacity="0"/>
                      </linearGradient>
                    </defs>
                    <polygon points={`${first},220 ${coords} ${last},220`} fill={`url(#${id}-fill-${i})`} />
                    <polyline fill="none" stroke={labs[i].stripe}
                      strokeWidth="2.5" strokeDasharray={i ? "8 5" : undefined}
                      strokeLinejoin="round" vectorEffect="non-scaling-stroke" points={coords} />
                  </g>
                );
              })}
            </svg>
            <i className="duel-crosshair" style={{left: `${100*x(at)}%`}} />
            {selected.map((point,i) => point && (
              <i key={labs[i].id} className="duel-marker" style={{
                left: `${100*x(point[0])}%`, top: `${100*y(point[1])}%`, color: labs[i].stripe, background: "currentColor",
              }} />
            ))}
            <input type="range" aria-label="Explore both labs’ odds" min={0} max={times.length-1}
              aria-valuetext={[stamp(at,"full"), ...labs.map((l,i) => `${l.name} ${selected[i] ? fmtOdds(selected[i]![1]) : "unavailable"}`)].join(", ")}
              value={index} onChange={e => setCursor(Number(e.target.value))}
              onBlur={() => setCursor(null)}
              onPointerLeave={e => { if (e.pointerType === "mouse") setCursor(null); }}
              onPointerMove={e => {
                const rect = e.currentTarget.getBoundingClientRect();
                const target = start + (end - start) * (e.clientX - rect.left) / rect.width;
                setCursor(times.reduce((nearest,t,i) => Math.abs(t-target) < Math.abs(times[nearest]-target) ? i : nearest, 0));
              }} />
            <div className="duel-axis">
              {Array.from({ length: days === 1 ? 5 : 8 }, (_, i) => (
                <span key={i} style={{left: (100 * i / (days === 1 ? 4 : 7)) + "%"}}>{stamp(start + i * (days === 1 ? day/4 : day), days === 1 ? "hour" : "day")}</span>
              ))}
            </div>
          </div>
          {series.map((points,i) => points.length < 2 && (
            <p key={labs[i].id} className="mt-2 text-sm text-fog">No history available for {labs[i].name}.</p>
          ))}
        </>
      )}
    </section>
  );
}
