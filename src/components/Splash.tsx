"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SITE } from "@/config/site";
import { ENTERED_KEY } from "@/lib/splash";
import Badge from "./Badge";

const GATED = new Set(["/", "/madness", "/teams", "/road", "/fans"]);

export default function Splash() {
  const path = (usePathname() ?? "/").replace(/\/+$/, "") || "/";
  const [open, setOpen] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const show = open && GATED.has(path);

  useEffect(() => {
    if (document.documentElement.dataset.entered) setOpen(false);
  }, []);

  useEffect(() => {
    if (!show) return;
    const html = document.documentElement;
    html.style.overflow = "hidden";
    button.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && enter();
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [show]);

  function enter() {
    try {
      localStorage.setItem(ENTERED_KEY, "1");
    } catch {}
    document.documentElement.dataset.entered = "1";
    setLeaving(true);
    setTimeout(() => setOpen(false), 220);
  }

  if (!show) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Welcome to ${SITE.name}`}
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-clip bg-night bg-[radial-gradient(900px_500px_at_50%_-120px,rgb(29_102_219/0.35),transparent_70%)] transition-opacity duration-200 [html[data-entered]_&]:hidden ${
        leaving ? "opacity-0" : "opacity-100"
      }`}
    >
      <div aria-hidden="true" className="absolute inset-0">
        <div className="absolute -left-24 top-0 h-full w-[18%] min-w-[90px] -skew-x-[18deg] bg-royal/80" />
        <div className="absolute -right-24 top-0 h-full w-[18%] min-w-[90px] -skew-x-[18deg] bg-royal/80" />
        <svg viewBox="0 0 400 300" className="absolute bottom-10 left-[14%] hidden w-[300px] text-royal md:block" fill="none" stroke="currentColor" strokeWidth="7">
          <path d="M0 30h80v60H0M80 60h70M0 150h80v60H0M80 180h70M150 60v120M150 120h90" />
        </svg>
        <svg viewBox="0 0 400 300" className="absolute right-[14%] top-10 hidden w-[300px] -scale-x-100 text-royal md:block" fill="none" stroke="currentColor" strokeWidth="7">
          <path d="M0 30h80v60H0M80 60h70M0 150h80v60H0M80 180h70M150 60v120M150 120h90" />
        </svg>
      </div>

      <div className="relative flex animate-rise flex-col items-center px-4 text-center">
        <Badge size={128} className="drop-shadow-[0_16px_28px_rgba(0,0,0,0.65)]" />
        <div className="mt-7 font-display text-[clamp(56px,12vw,128px)] font-black leading-[0.84] tracking-[-0.01em]">
          March Madness
          <br />
          <span className="hl">2027</span>
        </div>
        <div aria-hidden="true" className="dashes mt-6 w-64" />
        <p className="mt-5 font-hand text-2xl text-fog">exclusively on pump.fun</p>
        <button
          ref={button}
          type="button"
          onClick={enter}
          className="press mt-9 -skew-x-12 border border-royal bg-royal px-9 py-4 text-snow shadow-hard-lg"
        >
          <span className="inline-block skew-x-12 font-narrow text-2xl font-black uppercase tracking-[0.06em]">Enter the bracket →</span>
        </button>
      </div>
    </div>
  );
}
