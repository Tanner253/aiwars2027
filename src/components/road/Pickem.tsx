"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Crown, Link2, Share2 } from "lucide-react";
import { isAlive } from "@/config/candidates";
import { BALLOT, SITE } from "@/config/site";
import { fmtDate, fmtOdds } from "@/lib/format";
import { oddsCheckDate } from "@/lib/market";
import { useMarket, useTeamRows } from "@/lib/market-context";
import { EMPTY_BALLOT, ballotTeam, cleanBallot, decodeBallot, encodeBallot, type Ballot } from "@/lib/race";
import { IconX } from "../icons";
import TeamBadge from "../TeamBadge";
import TicketStub from "./TicketStub";

const DRAFT_KEY = "aiw27-pickem-v1";
const isPair = (b: Ballot) => !!(b.F1 && b.F2);

function Share({ ballot, shared }: { ballot: Ballot; shared: boolean }) {
  const [copy, setCopy] = useState<"idle" | "copied" | "manual">("idle");
  const [native, setNative] = useState(false);
  const [origin, setOrigin] = useState("");
  const url = `${origin}/race/?view=pickem&b=${encodeBallot(ballot)}`;
  const text = `${shared ? "The prediction" : "My pick"} for the #1 AI lab at the end of 2027 is ${ballotTeam(ballot.W)?.name}. Make your picks on ${SITE.name} $${SITE.ticker}.`;
  useEffect(() => {
    setOrigin(location.origin);
    setNative(typeof navigator.share === "function");
  }, []);
  useEffect(() => {
    if (copy !== "copied") return;
    const timer = setTimeout(() => setCopy("idle"), 2000);
    return () => clearTimeout(timer);
  }, [copy]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopy("copied");
    } catch {
      setCopy("manual");
    }
  };
  return (
    <div className="race-share">
      <button type="button" onClick={copyLink} className="btn">
        {copy === "copied" ? <Check size={16} /> : <Copy size={16} />}
        <span aria-live="polite">{copy === "copied" ? "Link copied" : "Copy link"}</span>
      </button>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}
        className="btn"
        target="_blank"
        rel="noopener noreferrer"
      >
        <IconX /> Share on X
      </a>
      {native && (
        <button type="button" onClick={() => navigator.share({ text, url }).catch(() => {})} className="btn">
          <Share2 size={16} /> Share
        </button>
      )}
      {copy === "manual" && (
        <label className="flex w-full items-center gap-3 rounded-md border border-edge bg-night px-3 py-2 text-fog">
          <Link2 size={16} />
          <input readOnly value={url} aria-label="Copy this link" onFocus={(e) => e.target.select()} className="min-w-0 flex-1 text-sm" />
        </label>
      )}
    </div>
  );
}

export default function Pickem({ code }: { code: string | null }) {
  const [draft, setDraft] = useState(EMPTY_BALLOT);
  const [final, setFinal] = useState(false);
  const [saved, setSaved] = useState<boolean | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const rows = useTeamRows();
  const { oddsEvent } = useMarket();
  const shared = decodeBallot(code);
  const ballot = shared ?? draft;
  const pair = [ballot.F1, ballot.F2].filter(Boolean);
  const complete = isPair(ballot) && !!ballot.W;

  useEffect(() => {
    try {
      const stored = cleanBallot(JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null"));
      setDraft(stored);
      setFinal(isPair(stored));
      if (stored.F1 || stored.F2) setSaved(true);
    } catch {
      setSaved(false);
    }
  }, []);

  function update(next: Ballot) {
    const clean = cleanBallot(next);
    setDraft(clean);
    setCelebrate(!!clean.W && draft.W !== clean.W);
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(clean));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }

  function changeStep(toFinal: boolean) {
    setFinal(toFinal);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.closest("section")?.scrollIntoView({ block: "nearest" });
    });
  }

  function pick(id: string) {
    if (final) {
      update({ ...draft, W: id });
      return;
    }
    const key = draft.F1 === id ? "F1" : draft.F2 === id ? "F2" : draft.F1 ? "F2" : "F1";
    const next = { ...draft, [key]: draft[key] === id ? null : id };
    update(next);
    if (isPair(next)) changeStep(true);
  }

  const options = rows.filter((lab) => !final || pair.includes(lab.id));
  const champion = ballotTeam(ballot.W);
  return (
    <div className="race-grid race-pickem">
      <section className="panel race-picker">
        {BALLOT.prize && (
          <p className="mb-5 border-b border-edge pb-5 text-sm text-fog">
            <b className="text-[var(--accent)]">{BALLOT.prize.winners} winners × {BALLOT.prize.solEach} SOL</b> · {BALLOT.prize.rules}
          </p>
        )}
        {shared ? (
          <>
            <span className="eyebrow">Shared prediction · Read only</span>
            <h2 className="race-title font-display mt-3">{champion ? `${champion.name} takes the crown` : "A look at the finalists"}</h2>
            <p className="my-5 text-sm text-fog">Who do you think will be #1 on December 31, 2027?</p>
            <Link className="btn primary" href="/race/?view=pickem" scroll={false}>Make your own picks <ArrowRight size={17} /></Link>
          </>
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="eyebrow">Step {final ? "02" : "01"} / 02</span>
              {final ? (
                <button type="button" className="race-action" onClick={() => changeStep(false)}><ArrowLeft size={14} /> Change finalists</button>
              ) : (
                <span className="text-xs text-fog" role="status">{pair.length} / 2 selected</span>
              )}
            </div>
            <h2 className="race-title font-display outline-none" ref={heading} tabIndex={-1}>
              {final ? "Who takes the crown?" : "Choose two finalists"}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-fog">
              {final ? "Pick which finalist will finish first on Text Arena." : isPair(draft)
                ? "Deselect a finalist to replace it, or continue with your picks."
                : "Pick the top two labs for December 31, 2027 in either order. Then choose your champion."}
            </p>
            {!final && oddsEvent && (
              <p className="mt-1 text-xs leading-relaxed text-fog">Odds shown are for {fmtDate(oddsCheckDate(oddsEvent), true)} on Polymarket.</p>
            )}
            <div className={`race-options ${final ? "race-final" : ""}`} role="group" aria-label={final ? "Champion" : "Finalists"}>
              {options.map((lab) => {
                const selected = final ? ballot.W === lab.id : pair.includes(lab.id);
                const out = !isAlive(lab);
                return (
                  <button
                    key={lab.id}
                    type="button"
                    disabled={final ? out : !selected && (out || isPair(draft))}
                    aria-pressed={selected}
                    onClick={() => pick(lab.id)}
                  >
                    <TeamBadge c={lab} size={final ? 56 : 32} />
                    <span className="min-w-0">
                      <span className="block font-semibold tracking-tight">{lab.name}</span>
                      <span className="block text-xs text-fog">{out ? "Out" : !final && oddsEvent && lab.odds !== null ? fmtOdds(lab.odds) : `$${lab.ticker}`}</span>
                    </span>
                    <span className="race-select-indicator">
                      {selected && (final ? <Crown size={16} /> : <Check size={13} strokeWidth={3} />)}
                    </span>
                  </button>
                );
              })}
            </div>
            {!final && isPair(draft) && (
              <button type="button" className="btn primary mt-5" onClick={() => changeStep(true)}>Choose champion <ArrowRight size={16} /></button>
            )}
            {final && complete && (
              <p className="mt-6 flex items-center gap-2 text-base font-semibold" role="status">
                <Crown key={champion?.id} className={celebrate ? "race-crown" : ""} size={18} color="var(--accent)" /> Your pick is {champion?.name}
              </p>
            )}
            {saved !== null && (
              <p className="mt-4 text-xs text-fog" role="status">
                {saved ? "Picks saved in this browser." : "This browser couldn’t save your picks. Copy the link when you finish."}
              </p>
            )}
          </>
        )}
        {complete && (final || shared) && <Share key={encodeBallot(ballot)} ballot={ballot} shared={!!shared} />}
      </section>
      <TicketStub ballot={ballot} shared={!!shared} celebrate={celebrate && !shared} />
    </div>
  );
}
