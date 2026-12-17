import { Check, Crown, Minus, X } from "lucide-react";
import { ballotTeam, scoreBallot, type Ballot } from "@/lib/race";
import { SymbolMark } from "../Brand";
import TeamBadge from "../TeamBadge";

export default function TicketStub({ ballot, shared, celebrate }: { ballot: Ballot; shared: boolean; celebrate: boolean }) {
  const score = scoreBallot(ballot);
  const champion = ballotTeam(ballot.W);

  return (
    <section className="race-ticket" aria-label={shared ? "Shared picks" : "Your picks"}>
      <header>
        <SymbolMark size={36} />
        <h2 className="font-display text-[28px] leading-none">2027 Pick’em</h2>
        <div aria-hidden="true" />
      </header>
      <div className="race-ticket-body">
        <div className="flex items-center justify-between">
          <span className="eyebrow">{shared ? "Shared picks" : "Your picks"}</span>
          <span className="eyebrow">Dec 31 · Noon ET</span>
        </div>
        <ol>
          {(["F1", "F2", "W"] as const).map((slot) => {
            const pick = ballotTeam(ballot[slot]);
            const verdict = score.verdict(slot);
            return (
              <li key={slot}>
                {pick ? (
                  <TeamBadge c={pick} size={36} />
                ) : (
                  <span className="race-blank-pick">{slot === "W" ? <Crown size={17} /> : <Minus size={15} />}</span>
                )}
                <span>
                  <span className="block text-xs text-fog">{slot === "W" ? "Champion" : "Finalist"}</span>
                  <span className="text-base font-semibold tracking-tight">{pick?.name ?? (shared ? "No pick" : "Open")}</span>
                </span>
                {verdict ? (
                  <span className={verdict === "right" ? "ml-auto text-up" : "ml-auto text-down"}>
                    {verdict === "right" ? <Check size={20} /> : <X size={20} />}
                    <span className="sr-only">{verdict === "right" ? "Correct" : "Missed"}</span>
                  </span>
                ) : slot === "W" && champion && (
                  <Crown key={champion.id} className={`ml-auto text-[var(--accent)] ${celebrate ? "race-crown" : ""}`} size={24} />
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <footer>
        <div className="race-barcode" aria-hidden="true" />
        {score.decided ? (
          <span className="text-sm font-semibold">{score.right} / {score.decided} correct</span>
        ) : (
          <span className="eyebrow">Scores Dec 31, 2027</span>
        )}
      </footer>
    </section>
  );
}
