"use client";

import { ArrowRight, ArrowUpRight, Flame, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { TEAMS } from "@/config/candidates";
import { SITE } from "@/config/site";
import { normalizeStats, type BurnEntry } from "@/lib/market";

const token = `$${SITE.ticker}`;
const scale = 1_000_000;
const initial = SITE.totalSupply * scale;
const decimals = new Intl.NumberFormat("en-US", { minimumFractionDigits: 6, maximumFractionDigits: 6 });
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 13 });

const sources = new Map([
  ["main", `${token} fees`],
  ["candidates", "Lab coin fees"],
  ["holdings", "Holdings"],
]);

type Snapshot = {
  burned: number | null;
  entries: BurnEntry[] | null;
  capturedAt: string | null;
  checkedAt: string;
};

async function readSnapshot(signal: AbortSignal): Promise<Snapshot> {
  const response = await fetch(SITE.statsUrl, { cache: "no-store", signal });
  if (!response.ok) throw new Error("Stats unavailable");
  const raw = await response.json();
  const stats = normalizeStats(raw);
  if (!stats) throw new Error("No snapshot");
  // Missing totals normalize to zero elsewhere. Only show an explicit, valid supply reading.
  // Do subtraction in integer base units (maximum 10^15, below Number.MAX_SAFE_INTEGER).
  const burned = typeof raw.totalBurned === "number" && raw.totalBurned >= 0 && raw.totalBurned <= SITE.totalSupply
    ? Math.round(raw.totalBurned * scale) : null;
  const receipts = new Map<string, BurnEntry>();
  for (const b of stats.burnLog) {
    if (b.amount >= 1 / scale && b.amount <= SITE.totalSupply && /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(b.signature)) {
      receipts.set(b.signature, b);
    }
  }
  const entries = Array.isArray(raw.burnLog)
    ? [...receipts.values()].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) : null;
  if (burned === null && !entries) throw new Error("No burn data");
  return { burned, entries, capturedAt: stats.capturedAt, checkedAt: new Date().toISOString() };
}

function Timestamp({ at }: { at: string }) {
  const [date, time] = new Date(at).toISOString().split("T");
  return <time dateTime={at}>{date} <span>{time.slice(0, 8)} UTC</span></time>;
}

function RecentBurns({ data, failed }: { data: Snapshot | null; failed: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const entries = data?.entries;
  return (
    <section className="bt-log" aria-labelledby="burn-history">
      <h2 id="burn-history" className="font-display">Recent burns</h2>
      <p>These are the latest {token} burns and the times the engine logged them. The all-time total is the original supply minus the remaining supply.</p>
      {entries?.length ? (
        <>
          <div className="bt-columns eyebrow" aria-hidden="true">
            <span>{token} burned</span><span>Source</span><span>Logged at</span><span>Receipt</span>
          </div>
          <ol id="burn-receipts">
            {entries.slice(0, expanded ? entries.length : 6).map(b => (
              <li className="bt-columns" key={b.signature}>
                <strong>{decimals.format(b.amount)}</strong>
                <span className="bt-source" data-source={b.coin}>{sources.get(b.coin) ?? "Other"}</span>
                <Timestamp at={b.at} />
                <a href={`https://solscan.io/tx/${b.signature}`} target="_blank" rel="noopener noreferrer"
                  aria-label={`View the ${decimals.format(b.amount)} ${token} burn on Solscan`}>
                  Solscan <ArrowUpRight size={15} aria-hidden />
                </a>
              </li>
            ))}
          </ol>
          {entries.length > 6 && (
            <button className="bt-expand" type="button" aria-expanded={expanded}
              aria-controls="burn-receipts" onClick={() => setExpanded(v => !v)}>
              {expanded ? "Show fewer" : `Show all ${entries.length} recent receipts`}
            </button>
          )}
        </>
      ) : (
        <p className="bt-empty" role="status">
          {!data && !failed ? "Loading receipts…" : entries ? "No recent burns in this log." : "Recent receipts are unavailable."}
        </p>
      )}
      {entries && data?.capturedAt && <p className="bt-stamp">Log snapshot <Timestamp at={data.capturedAt} /></p>}
    </section>
  );
}

function Guide() {
  return (
    <aside className="bt-guide" aria-labelledby="burn-funding">
      <div className="bt-pilots" aria-hidden="true" />
      <h2 id="burn-funding" className="font-display">What fuels the burn?</h2>
      <p>A share of creator fees from {TEAMS.length} lab coins and {token} funds burns.</p>
      <dl>
        <dt>Fees in {token}</dt>
        <dd>When lab coin fees arrive in {token}, the engine can burn that share directly.</dd>
        <dt>Fees in SOL</dt>
        <dd>The engine uses that share to buy {token} first, then burns the tokens.</dd>
        <dt>Holdings</dt>
        <dd>These burns remove {token} the creator already held.</dd>
      </dl>
      <Link href="/labs/">Meet the {TEAMS.length} labs <ArrowRight size={16} aria-hidden /></Link>
    </aside>
  );
}

export default function BurnTracker() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  // Read the public snapshot independently of market prices, which can be slow or unavailable.
  const refresh = useCallback(async () => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 12_000);
    setBusy(true);
    try {
      const next = await readSnapshot(controller.signal);
      if (request.current === controller) {
        setData(next);
        setFailed(false);
      }
    } catch {
      if (request.current === controller) setFailed(true);
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }, []);

  useEffect(() => {
    const update = () => { if (!document.hidden) void refresh(); };
    update();
    const interval = setInterval(update, 30_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
      request.current?.abort();
      request.current = null;
    };
  }, [refresh]);

  const burned = data?.burned ?? null;
  const [whole, fraction] = burned === null ? ["—"] : decimals.format(burned / scale).split(".");
  return (
    <>
      <section className="bt-hero" aria-labelledby="burn-title">
        <div className="wrap">
          <h1 id="burn-title" className="font-display"><Flame aria-hidden /> Burn tracker</h1>
          <div className="bt-label font-narrow">{token} burned · All time</div>
          <div className="bt-amount font-display" aria-live="polite" aria-atomic="true">
            <span className="sr-only">All-time {token} burned </span>
            {whole}{fraction && <span className="bt-fraction">.{fraction}</span>}
          </div>
          <dl className="bt-supply">
            <div><dt>Original supply burned</dt><dd>{burned === null ? "—" : percent.format(burned / initial)}</dd></div>
            <div><dt>Remaining {token}</dt><dd>{burned === null ? "—" : decimals.format((initial - burned) / scale)}</dd></div>
          </dl>
          <div className="bt-origin">
            <span>Initial supply {SITE.totalSupply.toLocaleString("en-US")}</span>
            <a href={`https://solscan.io/token/${SITE.mainMint}`} target="_blank" rel="noopener noreferrer">
              Verify on Solscan <ArrowUpRight size={15} aria-hidden />
            </a>
          </div>
        </div>
      </section>
      <div className="bt-status">
        <div className="wrap">
          <div className="bt-feedback">
            <span className="bt-checked" role="status" data-offline={failed || burned === null}>
              {failed ? (data ? "Refresh failed · Last known values" : "Burn data unavailable")
                : !data ? "Checking supply…" : burned === null ? "Supply unavailable" : "Auto-refresh every 30s"}
            </span>
            {data && <span>Checked <Timestamp at={data.checkedAt} /></span>}
          </div>
          <button type="button" disabled={busy} onClick={refresh}>
            <RefreshCw size={15} aria-hidden /> Refresh
          </button>
        </div>
      </div>
      <div className="wrap bt-grid">
        <RecentBurns data={data} failed={failed} />
        <Guide />
      </div>
    </>
  );
}
