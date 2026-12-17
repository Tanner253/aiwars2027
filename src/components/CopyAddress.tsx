"use client";

import { useEffect, useState } from "react";
import { Copy, Check } from "lucide-react";

export default function CopyAddress({ address }: { address: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [state]);
  return (
    <div className="panel flex w-full max-w-lg items-center gap-2 p-4">
      <div className="min-w-0 flex-1">
        <p className="eyebrow mb-1.5">Contract address</p>
        <p className="font-mono text-xs break-all select-all">{address || "Available at launch"}</p>
      </div>
      {address && <button className="btn compact shrink-0" type="button" onClick={async () => {
        try { await navigator.clipboard.writeText(address); setState("copied"); }
        catch { setState("failed"); }
      }} aria-live="polite">
        {state === "copied" ? <><Check size={14}/> Copied</> : state === "failed" ? "Copy failed" : <><Copy size={14}/> Copy</>}
      </button>}
    </div>
  );
}
