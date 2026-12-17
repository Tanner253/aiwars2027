"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { isAlive } from "@/config/candidates";
import { fmtOdds } from "@/lib/format";
import { useTeamRows, type TeamRow } from "@/lib/market-context";
import { winner } from "@/lib/race";
import Badge from "../Badge";
import SectionTitle from "../SectionTitle";
import TeamBadge from "../TeamBadge";
import { Wrap } from "../ui";

// The coin teams as a blank office bracket, seeded 1–16 by Polymarket title odds: the top half of
// the field on the left, the bottom half on the right, narrowing to one champion in the middle.
// It's for fun; the real bracket is set on Selection Sunday.
const LEFT = [1, 16, 8, 9, 5, 12, 4, 13];
const RIGHT = [6, 11, 3, 14, 7, 10, 2, 15];

// Geometry in a 1200 × 520 box, mirrored for the right half.
const W = 1200;
const H = 520;
const T = Array.from({ length: 8 }, (_, i) => 30 + i * 65.7);
const M = [0, 1, 2, 3].map((j) => (T[2 * j] + T[2 * j + 1]) / 2);
const R = [0, 1].map((j) => (M[2 * j] + M[2 * j + 1]) / 2);
const F = (R[0] + R[1]) / 2;
const SLOT = { w: 190, h: 46 };
const CHAMP = { x: 520, w: 160, h: 200 };

type Seeded = { r: TeamRow; seed: number };

function useSeeded(): (Seeded | null)[][] {
  const rows = [...useTeamRows()].sort((a, b) => (b.odds ?? -1) - (a.odds ?? -1));
  const at = (seed: number): Seeded | null => (rows[seed - 1] ? { r: rows[seed - 1], seed } : null);
  return [LEFT.map(at), RIGHT.map(at)];
}

// Draw the lines once the bracket scrolls into view.
function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

function Lines({ seen }: { seen: boolean }) {
  const p = (d: string, delay: number, key: string) => (
    <path key={key} d={d} pathLength={1} className={seen ? "draw" : "opacity-0"} style={{ ["--d" as string]: `${delay}s` }} />
  );
  const half = [
    ...[0, 1, 2, 3].flatMap((j) => [
      p(`M190 ${T[2 * j]}H202V${T[2 * j + 1]}H190M202 ${M[j]}H300`, 0.1 + j * 0.06, `a${j}`),
    ]),
    ...[0, 1].map((j) => p(`M300 ${M[2 * j]}H311V${M[2 * j + 1]}H300M311 ${R[j]}H400`, 0.55 + j * 0.06, `b${j}`)),
    p(`M400 ${R[0]}H410V${R[1]}H400M410 ${F}H520`, 0.95, "c"),
  ];
  const marks = [
    ...M.map((y, j) => [257, y, `m${j}`] as const),
    ...R.map((y, j) => [361, y, `r${j}`] as const),
    [460, F, "f"] as const,
  ];
  const lines = (
    <g fill="none" stroke="var(--color-royal)" strokeWidth="3.5" strokeLinejoin="miter">
      {half}
    </g>
  );
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
      {lines}
      <g transform={`translate(${W} 0) scale(-1 1)`}>{lines}</g>
      <g fontFamily="var(--ff-hand)" fontSize="20" fill="rgb(243 245 247 / 0.22)" textAnchor="middle">
        {marks.flatMap(([x, y, k]) =>
          [x, W - x].map((cx, i) => (
            <text key={k + i} x={cx} y={y - 7} className={seen ? "animate-rise" : "opacity-0"}>
              ?
            </text>
          )),
        )}
      </g>
    </svg>
  );
}

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

function Slot({ s, right }: { s: Seeded | null; right?: boolean }) {
  if (!s) return <div className="hatch h-full rounded-lg border-2 border-dashed border-edge" />;
  const { r, seed } = s;
  const out = !isAlive(r);
  return (
    <Link
      href={`/teams/#${r.id}`}
      title={r.name}
      className={`group flex h-full min-w-0 items-center gap-1.5 rounded-lg border-2 border-edge bg-plate px-1.5 shadow-hard-sm transition hover:-translate-y-0.5 hover:bg-royal ${
        right ? "flex-row-reverse text-right" : ""
      } ${out ? "opacity-45" : ""}`}
    >
      <span className={`w-6 shrink-0 rounded-md text-center font-mono text-[11px] font-bold leading-5 ${seed <= 4 ? "bg-royal text-snow" : "bg-night-2"}`}>{seed}</span>
      <TeamBadge c={r} size={24} dim={false} />
      <span className={`min-w-0 flex-1 truncate text-[13px] font-semibold ${out ? "line-through" : ""}`}>{r.school}</span>
      <span className="shrink-0 font-mono text-[11px] tabular-nums text-snow/55">{fmtOdds(r.odds)}</span>
    </Link>
  );
}

function Champion() {
  const w = winner();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-edge bg-royal p-3 text-center shadow-hard">
      <span className="font-narrow text-[13px] font-bold uppercase tracking-[0.1em]">Champion</span>
      {w ? <TeamBadge c={w} size={64} /> : <Badge size={64} />}
      <span className="font-display text-lg font-black leading-tight tracking-[-0.01em]">{w ? w.name : "Who wins it all?"}</span>
      <span className="font-mono text-[11px] text-snow/60">Apr 5, 2027 · Ford Field</span>
    </div>
  );
}

export default function TheField() {
  const [left, right] = useSeeded();
  const [ref, seen] = useSeen<HTMLDivElement>();
  const col = (x: number, label: string) => (
    <span
      key={label + x}
      className="absolute -top-9 -translate-x-1/2 rounded-full border-2 border-edge bg-plate px-2.5 py-0.5 font-mono text-[11px] font-bold"
      style={{ left: pct(x, W) }}
    >
      {label}
    </span>
  );

  return (
    <section className="border-b-2 border-edge py-14 sm:py-20">
      <Wrap>
        <SectionTitle
          kicker="The field"
          title={
            <>
              16 coins. <span className="hl">One champion.</span>
            </>
          }
          aside={<p className="max-w-xs font-hand text-lg leading-snug text-sky">seeded by title odds, just for fun. the real bracket drops on Selection Sunday, Mar 14</p>}
        />

        {/* Desktop: the full bracket. */}
        <div ref={ref} className="relative mt-14 hidden aspect-[1200/520] w-full lg:block">
          {col(95, "Top 16")}
          {col(257, "8")}
          {col(361, "4")}
          {col(460, "2")}
          {col(600, "1")}
          {col(W - 460, "2")}
          {col(W - 361, "4")}
          {col(W - 257, "8")}
          {col(W - 95, "Top 16")}
          <Lines seen={seen} />
          {[left, right].map((side, k) =>
            side.map((s, i) => (
              <div
                key={`${k}-${i}`}
                className="absolute"
                style={{
                  left: pct(k ? W - SLOT.w : 0, W),
                  top: pct(T[i] - SLOT.h / 2, H),
                  width: pct(SLOT.w, W),
                  height: pct(SLOT.h, H),
                }}
              >
                <Slot s={s} right={k === 1} />
              </div>
            )),
          )}
          <div
            className="absolute"
            style={{ left: pct(CHAMP.x, W), width: pct(CHAMP.w, W), top: pct(F - CHAMP.h / 2, H), height: pct(CHAMP.h, H) }}
          >
            <Champion />
          </div>
        </div>

        {/* Mobile & tablet: the eight opening matchups, then the champion. */}
        <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
          {[...left, ...right].reduce<(Seeded | null)[][]>((acc, s, i) => (i % 2 ? (acc[acc.length - 1].push(s), acc) : [...acc, [s]]), []).map((pair, i) => (
            <div key={i} className="relative grid gap-1.5 rounded-lg border-2 border-edge bg-night-2 p-2 pr-8">
              <div className="h-11">
                <Slot s={pair[0]} />
              </div>
              <div className="h-11">
                <Slot s={pair[1]} />
              </div>
              <span aria-hidden="true" className="absolute right-2 top-1/2 -translate-y-1/2 font-hand text-xl text-snow/40">
                vs
              </span>
            </div>
          ))}
          <div className="h-56 sm:col-span-2">
            <Champion />
          </div>
        </div>
      </Wrap>
    </section>
  );
}
