"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CONFERENCES, isAlive } from "@/config/candidates";
import { BALLOT, SITE } from "@/config/site";
import { fmtOdds } from "@/lib/format";
import { useTeamRows } from "@/lib/market-context";
import { EMPTY_BALLOT, ballotTeam, cleanBallot, decodeBallot, encodeBallot, scoreBallot, type Ballot as B } from "@/lib/race";
import Badge from "../Badge";
import { IconX } from "../icons";
import TeamBadge from "../TeamBadge";
import { PicksCelebration, Stub } from "./TicketStub";

const DRAFT_KEY = "aiw27-pickem-v1";
type Slot = keyof B;
const SLOTS: { key: Slot; label: string }[] = [
  { key: "F1", label: "Top two" },
  { key: "F2", label: "Top two" },
  { key: "W", label: "#1 at the crown" },
];

// Pick'em: call the top two labs at the 2027 crown and which one holds #1, share it, get scored
// once the crown is decided.
export default function Pickem() {
  const [ballot, setBallot] = useState<B>(EMPTY_BALLOT);
  const [shared, setShared] = useState<B | null>(null);
  const [picking, setPicking] = useState<Slot | null>(null);
  const [copied, setCopied] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const endCelebration = useCallback(() => setCelebrate(false), []);

  useEffect(() => {
    setShared(decodeBallot(new URLSearchParams(window.location.search).get("b")));
    try {
      setBallot(cleanBallot(JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null")));
    } catch {}
  }, []);

  const update = (next: B) => {
    const b = cleanBallot(next);
    // Celebrate the moment the picks become complete, not when saved ones load.
    if (!(ballot.F1 && ballot.F2 && ballot.W) && b.F1 && b.F2 && b.W) setCelebrate(true);
    setBallot(b);
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(b));
    } catch {}
  };

  const makeOwn = () => {
    setShared(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("b");
    history.replaceState(null, "", url);
  };

  const shown = shared ?? ballot;
  const complete = !!(shown.F1 && shown.F2 && shown.W);
  const score = scoreBallot(shown);
  const champ = ballotTeam(shown.W);
  const link = typeof window === "undefined" ? "" : `${window.location.origin}/race/?view=pickem&b=${encodeBallot(shown)}`;
  const tweet = champ ? `My call: ${champ.name} holds the #1 AI model at the end of 2027. Make yours on ${SITE.name} $${SITE.ticker}` : `Making my AI race picks on ${SITE.name} $${SITE.ticker}`;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display font-black text-[clamp(34px,5vw,62px)] leading-none">Pick&apos;em</h2>
          <p className="mt-2 max-w-xl text-snow/75">Call the two labs on top of the leaderboard at the 2027 crown, and which one holds #1. Share your picks and see how they score on Dec 31, 2027.</p>
        </div>
        {shared && (
          <button type="button" onClick={makeOwn} className="rounded-md border-2 border-edge px-4 py-2 font-narrow font-bold uppercase tracking-[0.06em] hover:bg-plate-2 hover:text-snow">
            Make your own →
          </button>
        )}
      </div>

      <div className="mb-5 rounded-md border border-edge bg-plate px-4 py-3 font-narrow font-bold uppercase tracking-[0.06em]">
        {BALLOT.prize ? (
          <>
            <span className="text-sky">
              {BALLOT.prize.winners} winners × {BALLOT.prize.solEach} SOL
            </span>
            <span className="ml-2 text-snow/80">{BALLOT.prize.rules}</span>
          </>
        ) : (
          <span className="text-snow/80">Giveaways for the best picks are announced on our socials.</span>
        )}
      </div>

      {shared && <div className="mb-4 rounded-sm bg-royal px-4 py-2 font-narrow text-sm font-bold uppercase tracking-[0.06em] text-snow">Shared picks · read only</div>}

      <div className="grid gap-4 md:grid-cols-3">
        {SLOTS.map((s) => {
          const c = ballotTeam(shown[s.key]);
          const verdict = score.verdict(s.key);
          return (
            <button
              key={s.key}
              type="button"
              disabled={!!shared}
              onClick={() => setPicking(s.key)}
              className={`relative flex min-h-[210px] flex-col items-center justify-center gap-3 overflow-hidden rounded-xl p-4 text-center transition ${
                s.key === "W" ? "border-2 border-edge bg-royal shadow-hard" : "panel"
              } ${shared ? "cursor-default" : "hover:-translate-y-1"}`}
              style={c ? { background: `linear-gradient(160deg, color-mix(in srgb, ${c.color} 35%, var(--color-plate)), var(--color-plate) 70%)` } : undefined}
            >
              <span className={`font-narrow text-xs font-bold uppercase tracking-[0.1em] ${s.key === "W" && !c ? "text-snow" : "text-sky"}`}>{s.label}</span>
              {c ? (
                <>
                  <TeamBadge c={c} size={80} />
                  <span className="font-display font-black text-2xl leading-tight tracking-[-0.01em]">{c.name}</span>
                </>
              ) : (
                <>
                  {s.key === "W" ? (
                    <Badge size={70} />
                  ) : (
                    <span className="flex h-[80px] w-[80px] items-center justify-center rounded-full border-2 border-dashed border-edge font-display font-black text-3xl text-snow/55">?</span>
                  )}
                  <span className="font-narrow font-bold uppercase tracking-[0.06em] text-snow/60">{shared ? "No pick" : "Tap to pick"}</span>
                </>
              )}
              {verdict && (
                <span className={`absolute right-2 top-2 rounded-sm px-2 py-0.5 font-narrow text-xs font-bold uppercase ${verdict === "right" ? "bg-up text-snow" : "bg-down text-snow"}`}>
                  {verdict === "right" ? "✓ Called it" : "✗ Missed"}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="rounded-lg border-2 border-edge bg-plate px-4 py-3">
          <div className="font-narrow text-xs font-bold uppercase tracking-[0.1em] text-snow/60">Picks vs reality</div>
          <div className="font-display font-black text-2xl tracking-[-0.01em]">{score.decided ? `${score.right}/${score.decided} calls right so far` : "Nothing decided yet"}</div>
          <p className="mt-1 text-sm text-snow/60">Calls are scored only once the crown is decided: the Text Arena leaderboard at noon ET on Dec 31, 2027.</p>
        </div>
        {complete && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                } catch {}
              }}
              className="rounded-md bg-royal px-4 py-3 font-narrow font-bold uppercase tracking-[0.06em] text-snow shadow-hard-sm"
            >
              <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
            </button>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(tweet)}&url=${encodeURIComponent(link)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-md bg-plate border-2 border-edge px-4 py-3 font-narrow font-bold uppercase tracking-[0.06em] text-snow"
            >
              <IconX /> Share on X
            </a>
            <NativeShare text={tweet} url={link} />
          </div>
        )}
      </div>

      {complete && champ && !shared && (
        <div className="mt-8 flex flex-col items-center justify-center gap-4 text-center sm:flex-row sm:text-left">
          <Stub size={180} className="shrink-0 -rotate-6 drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]" />
          <p className="font-display font-black text-[clamp(28px,4vw,44px)] leading-tight tracking-[-0.01em]">
            <span className="text-sky">{champ.name}</span> takes the crown
          </p>
        </div>
      )}

      {celebrate && <PicksCelebration onDone={endCelebration} />}

      {picking && <Picker slot={picking} ballot={ballot} onClose={() => setPicking(null)} onPick={(id) => update({ ...ballot, [picking]: id })} />}
    </div>
  );
}

function NativeShare({ text, url }: { text: string; url: string }) {
  const [can, setCan] = useState(false);
  useEffect(() => setCan(typeof navigator.share === "function"), []);
  if (!can) return null;
  return (
    <button type="button" onClick={() => navigator.share({ text, url }).catch(() => {})} className="rounded-md bg-plate border-2 border-edge px-4 py-3 font-narrow font-bold uppercase tracking-[0.06em] text-snow">
      Share…
    </button>
  );
}

function Picker({ slot, ballot, onClose, onPick }: { slot: Slot; ballot: B; onClose: () => void; onPick: (id: string) => void }) {
  const rows = useTeamRows();
  const panel = useRef<HTMLDivElement>(null);
  const finalists = new Set([ballot.F1, ballot.F2].filter(Boolean));
  const other = slot === "F1" ? ballot.F2 : slot === "F2" ? ballot.F1 : null;
  const options = rows
    .filter((r) => (slot === "W" ? finalists.has(r.id) : r.id !== other))
    .sort((a, b) => Number(isAlive(b)) - Number(isAlive(a)) || (b.odds ?? -1) - (a.odds ?? -1));

  useEffect(() => {
    panel.current?.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [onClose]);

  const title = SLOTS.find((s) => s.key === slot)!.label;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-night/80 p-3 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={`Pick the ${title}`}
        onClick={(e) => e.stopPropagation()}
        className="panel flex max-h-[85vh] w-full max-w-[560px] flex-col overflow-hidden rounded-xl"
      >
        <div className="flex items-center justify-between border-b border-edge px-4 py-3">
          <span className="font-display font-black text-2xl tracking-[-0.01em]">Pick the {title}</span>
          <button type="button" onClick={onClose} aria-label="Close" className="px-2 py-1 font-display font-black text-xl text-snow/70 hover:text-snow">
            ✕
          </button>
        </div>
        {slot === "W" && finalists.size < 2 && <p className="border-b border-edge px-4 py-2 text-sm text-sky">Pick both of the top two first, then choose between them.</p>}
        <ul className="overflow-y-auto p-2">
          {options.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                disabled={!isAlive(r)}
                onClick={() => {
                  onPick(r.id);
                  onClose();
                }}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition hover:bg-royal disabled:cursor-not-allowed disabled:opacity-40 ${
                  ballot[slot] === r.id ? "bg-royal/40 outline outline-2 outline-sky" : ""
                }`}
              >
                <TeamBadge c={r} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold uppercase">{r.name}</span>
                  <span className="font-narrow text-xs font-bold uppercase tracking-[0.06em]" style={{ color: CONFERENCES[r.conference].text }}>
                    {CONFERENCES[r.conference].short} · ${r.ticker}
                    {!isAlive(r) && " · Out"}
                  </span>
                </span>
                <span className="text-sky font-mono text-sm">{fmtOdds(r.odds)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
