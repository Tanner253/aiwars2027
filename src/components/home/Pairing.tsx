import { PAIRING } from "@/config/site";
import SectionTitle from "../SectionTitle";
import { Wrap } from "../ui";

const FILLS = ["bg-royal", "bg-plate", "bg-royal", "bg-plate", "bg-royal-2 text-snow", "bg-plate"];

export default function Pairing() {
  return (
    <section className="border-b-2 border-edge py-14 sm:py-20">
      <Wrap>
        <SectionTitle kicker="Why it works" title={PAIRING.title} />
        <p className="-mt-3 mb-9 max-w-2xl text-lg text-snow/75">{PAIRING.intro}</p>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PAIRING.points.map((p, i) => (
            <div
              key={p.title}
              className={`relative overflow-hidden rounded-xl border-2 border-edge p-5 shadow-hard ${FILLS[i % FILLS.length]} ${i === 0 ? "sm:col-span-2" : ""}`}
            >
              <div className="font-mono text-sm font-bold opacity-70">{String(i + 1).padStart(2, "0")}</div>
              <h3 className="mt-1 font-display text-[26px] font-black leading-tight tracking-[-0.01em]">{p.title}</h3>
              <p className="mt-2 opacity-85">{p.body}</p>
            </div>
          ))}
        </div>
      </Wrap>
    </section>
  );
}
