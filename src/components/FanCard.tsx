"use client";

import { ArrowUpRight, Check, ChevronLeft, ChevronRight, LockKeyhole, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { SITE, VOTER_CARD } from "@/config/site";
import {
  BADGES,
  TIERS,
  badgeLine,
  badgeLit,
  isSolanaAddress,
  tierOf,
  type RosterEntry,
  type RosterMeta,
  type RosterPage,
} from "@/config/voters";
import { fmtNum, shortAddr } from "@/lib/format";
import { DEMO } from "@/lib/market";
import { SymbolMark } from "./Brand";
import PageHero from "./PageHero";
import BadgeIcon from "./fans/BadgeIcon";
import { demoRoster, demoWallet, findOwner, remoteRoster, type RosterSource } from "./fans/roster";
import "./fans/fans.css";

type Status = "loading" | "ready" | "closed" | "error";
type Lookup = "idle" | "searching" | "found" | "missing" | "invalid" | "error";

export default function FanCard() {
  const source = useMemo<RosterSource | null>(
    () => (DEMO ? demoRoster() : VOTER_CARD.enabled ? remoteRoster(VOTER_CARD.rosterUrl) : null),
    [],
  );
  const [status, setStatus] = useState<Status>(source ? "loading" : "closed");
  const [meta, setMeta] = useState<RosterMeta | null>(null);
  const [page, setPage] = useState<RosterPage | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [paging, setPaging] = useState(false);
  const [query, setQuery] = useState("");
  const [lookup, setLookup] = useState<Lookup>("idle");
  const board = useRef<HTMLDivElement>(null);
  const busy = paging || lookup === "searching";

  useEffect(() => {
    if (!source) return;
    let active = true;
    async function loadRoster(roster: RosterSource) {
      try {
        const m = await roster.meta();
        const firstPage = m ? await roster.page(1) : null;
        if (active) {
          setMeta(m);
          setPage(firstPage);
          setStatus(m ? "ready" : "closed");
        }
      } catch {
        if (active) setStatus("error");
      }
    }
    loadRoster(source);
    return () => { active = false; };
  }, [source, attempt]);

  async function changePage(n: number) {
    if (!source || busy) return;
    setPaging(true);
    setLookup("idle");
    try {
      setPage(await source.page(n));
      board.current?.scrollIntoView({ block: "start" });
    } catch {
      setStatus("error");
    } finally {
      setPaging(false);
    }
  }

  async function search(e: FormEvent) {
    e.preventDefault();
    if (!source || !meta || busy) return;
    const q = query.trim();
    if (!isSolanaAddress(q)) return setLookup("invalid");
    setLookup("searching");
    try {
      const hit = await findOwner(source, meta, q);
      if (!hit) return setLookup("missing");
      setPage(await source.page(hit.page));
      setLookup("found");
    } catch {
      setLookup("error");
    }
  }

  const focus = lookup === "found" ? query.trim() : undefined;
  useEffect(() => {
    if (focus) document.getElementById(`voter-${focus}`)?.scrollIntoView({ block: "center" });
  }, [focus]);

  function updateQuery(value: string) {
    setQuery(value);
    setLookup("idle");
  }

  return (
    <>
      <PageHero
        kicker="Holder leaderboard"
        title="Fan card"
        subtitle={`Wallets holding $${SITE.ticker} or a lab coin join the roster. Earlier and more consistent holders rank higher.`}
      >
        {status === "closed" && (
          <p className="fan-closed"><LockKeyhole size={15} aria-hidden />Roster opens when ${SITE.ticker} launches</p>
        )}
      </PageHero>

      <div className="wrap fans">
        {status !== "closed" && (
          <section aria-labelledby="roster-label" className="fan-roster" ref={board}>
            <div className="fan-heading">
              <h2 className="font-display" id="roster-label">Fan roster</h2>
              {meta && <span className="eyebrow">{fmtNum(meta.totalEntries)} wallets</span>}
            </div>
            {status === "error" ? (
              <div className="panel fan-message" role="alert">
                We couldn’t load the roster.
                <button className="btn" onClick={() => {
                  setStatus("loading");
                  setAttempt((n) => n + 1);
                }}>Try again</button>
              </div>
            ) : status === "loading" ? (
              <div className="panel fan-message" role="status">Loading roster…</div>
            ) : page && meta && (
              <>
                <form onSubmit={search} className="fan-search">
                  <label>
                    <Search size={18} aria-hidden />
                    <input
                      aria-label="Solana wallet address"
                      value={query}
                      onChange={(e) => updateQuery(e.target.value)}
                      placeholder="Enter a public Solana address"
                      spellCheck={false}
                      autoComplete="off"
                      readOnly={busy}
                      aria-invalid={lookup === "invalid"}
                    />
                    {query && <button type="button" aria-label="Clear search" disabled={busy} onClick={() => updateQuery("")}><X size={16} /></button>}
                  </label>
                  <button type="submit" className="btn primary" disabled={busy}>
                    {lookup === "searching" ? "Searching…" : "Find card"}
                  </button>
                </form>
                {DEMO && <button className="mt-2 text-sm underline" disabled={busy} onClick={() => updateQuery(demoWallet())}>Try a demo wallet</button>}
                <p className="fan-status" role="status">
                  {lookup === "invalid" && "Enter a valid Solana address."}
                  {lookup === "missing" && "This wallet isn’t on the 2027 roster."}
                  {lookup === "error" && "Wallet lookup failed. Try again."}
                  {lookup === "found" && `Wallet found on page ${page.page}.`}
                </p>
                <div className="panel fan-board" aria-busy={busy}>
                  <div className="fan-grid eyebrow">
                    <span>Rank</span><span>Wallet</span><span>Tier</span>
                    <span className="fan-rating">Rating</span><span className="fan-icons">Badges</span>
                  </div>
                  {page.entries.map((e) => (
                    <Row key={e.owner} entry={e} resolved={page.resolvedResultBadges} focused={e.owner === focus} />
                  ))}
                  <div className="fan-pagination">
                    <button className="btn" disabled={busy || page.page <= 1} onClick={() => changePage(page.page - 1)}>
                      <ChevronLeft size={16} aria-hidden /> Prev
                    </button>
                    <span aria-live="polite">{page.page} / {meta.pageCount}</span>
                    <button className="btn" disabled={busy || page.page >= meta.pageCount} onClick={() => changePage(page.page + 1)}>
                      Next <ChevronRight size={16} aria-hidden />
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        <TierPreview />
        <section aria-labelledby="badges-label">
          <div className="fan-heading">
            <h2 className="font-display" id="badges-label">Badges</h2>
            <span className="eyebrow">{BADGES.length} to collect</span>
          </div>
          <ul className="fan-badges">
            {BADGES.map((b) => (
              <li key={b.key} className="panel">
                <BadgeIcon k={b.key} lit={b.kind !== "mystery"} size={48} />
                <div>
                  <h3>{b.kind === "mystery" ? "Mystery badge" : b.label}</h3>
                  <p>{b.kind === "mystery" ? "Details to be revealed." : b.how.replace("$aiwars", "$AIWARS") + "."}</p>
                  {"resolvesAt" in b && <small>{b.resolvesAt}</small>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

const tiers = ["#ff601c", "#a0d0ec", "#c9b6fe", "#eaedee", "#ffc756"];

function TierPreview() {
  const [index, setIndex] = useState(0);
  const tier = TIERS[index];
  return (
    <section aria-labelledby="tier-label">
      <div className="fan-heading">
        <h2 className="font-display" id="tier-label">Fan tiers</h2>
        <p>Ranks update each fee cycle and lock at the 2027 crown.</p>
      </div>
      <div className="panel fan-preview" style={{ "--pass": tiers[index] } as CSSProperties}>
        <div className="fan-stage" aria-hidden="true">
          <div className="fan-pass">
            <div className="pass-front">
              <div className="pass-brand"><SymbolMark size={32} />AI Wars 2027</div>
              <div>
                <div className="pass-tier">Tier 0{index + 1}</div>
                <div className="pass-name font-display">{tier.label}</div>
              </div>
              <div className="pass-footer">
                <div>Fan card</div>
                <div className="pass-meter">
                  {TIERS.map((t, i) => <i key={t.key} data-lit={i <= index} />)}
                </div>
              </div>
            </div>
            <div className="pass-stub"><div>Preview</div><div className="pass-code" /></div>
          </div>
        </div>
        <div className="fan-tier-list" role="group" aria-label="Preview a fan tier">
          {TIERS.map((t, i) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={index === i}
              onClick={() => setIndex(i)}
            >
              <span className="fan-num">0{i + 1}</span>
              <strong>{t.label}</strong>
              <span className="fan-note">{t.blurb}</span>
              {index === i ? <Check size={17} aria-hidden /> : <ChevronRight size={16} aria-hidden />}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Row({ entry, resolved, focused }: { entry: RosterEntry; resolved: readonly string[]; focused: boolean }) {
  const tier = tierOf(entry.band);
  return (
    <div id={`voter-${entry.owner}`} className="fan-grid fan-row" data-found={focused}>
      <span className="fan-num">{entry.rank}</span>
      <a
        href={`https://solscan.io/account/${entry.owner}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`View ${entry.owner} on Solscan`}
      >
        <span className="xl:hidden">{shortAddr(entry.owner)}</span>
        <span className="hidden xl:inline">{entry.owner}</span>
        <ArrowUpRight size={13} aria-hidden />
      </a>
      <strong>{tier?.label ?? entry.band}</strong>
      <span className="fan-rating"><LockKeyhole size={13} aria-hidden />Sealed</span>
      <span className="fan-icons">
        {BADGES.map((b) => {
          const line = badgeLine(b, entry, resolved);
          const name = b.kind === "mystery" ? "Mystery badge" : b.label;
          const earned = badgeLit(b, entry, resolved);
          const note = b.kind === "mystery" ? "Details to be revealed" : b.kind === "standing" ? (earned ? "Earned" : "Not earned") : line;
          return (
            <span key={b.key} tabIndex={0} role="img" aria-label={`${name}, ${note}`}>
              <BadgeIcon k={b.key} lit={earned} size={22} />
              <span className="fan-tooltip"><b>{name}</b>{note}</span>
            </span>
          );
        })}
      </span>
    </div>
  );
}
