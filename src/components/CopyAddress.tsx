"use client";

import { useState } from "react";

export default function CopyAddress({ address }: { address: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const label = <span className="block font-narrow text-[12px] font-bold uppercase tracking-[0.1em] text-snow/55">Contract address</span>;
  if (!address) {
    return (
      <div className="hatch w-full max-w-[520px] rounded-xl border-2 border-dashed border-edge bg-plate px-3 py-2.5">
        {label}
        <span className="font-mono text-sm text-snow/70">Drops at launch</span>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(address);
          setState("copied");
        } catch {
          setState("failed");
        }
        setTimeout(() => setState("idle"), 1800);
      }}
      className="press group flex w-full max-w-[520px] items-center gap-3 rounded-xl border-2 border-edge bg-plate px-3 py-2.5 text-left shadow-hard"
    >
      <span className="min-w-0 flex-1">
        {label}
        <span className="block truncate font-mono text-sm">{address}</span>
      </span>
      <span aria-live="polite" className="shrink-0 rounded-full border-2 border-edge bg-royal px-3 py-1 font-narrow text-sm font-bold uppercase tracking-[0.06em]">
        {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : "Copy"}
      </span>
    </button>
  );
}
