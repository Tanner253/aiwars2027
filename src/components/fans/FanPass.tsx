"use client";

import { Rotate3d } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { TIERS } from "@/config/voters";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { SymbolMark } from "../Brand";
import "./pass.css";

export default function FanPass({ index }: { index: number }) {
  const [back, setBack] = useState(false);
  const reduced = useReducedMotion();
  const pass = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const current = useRef({ x: .3, y: -.35 });
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const tier = TIERS[index];

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Tilt and specular highlights share one smoothed light position. No animation
  // frame runs once the card comes to rest. The hit target never rotates.
  function lean(x: number, y: number) {
    if (reduced) return;
    cancelAnimationFrame(frame.current);
    function step() {
      const card = pass.current;
      if (!card) return;
      const p = current.current;
      p.x += (x - p.x) * .18;
      p.y += (y - p.y) * .18;
      card.style.setProperty("--tx", p.x.toFixed(3));
      card.style.setProperty("--ty", p.y.toFixed(3));
      if (Math.abs(p.x - x) + Math.abs(p.y - y) > .002) frame.current = requestAnimationFrame(step);
    }
    frame.current = requestAnimationFrame(step);
  }

  function track(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary) return;
    const touch = drag.current;
    if (touch && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > 9) touch.moved = true;
    if (reduced) return;
    const r = e.currentTarget.getBoundingClientRect();
    const axis = (n: number) => Math.max(-1, Math.min(1, n * 2 - 1));
    lean(axis((e.clientX - r.left) / r.width), axis((e.clientY - r.top) / (r.height - 36)));
  }

  function release() { lean(.3, -.35); }

  return (
    <div className="fan-stage">
      <button
        className="fan-inspect"
        type="button"
        aria-label={`${tier.label} card preview. Show ${back ? "front" : "back"}`}
        data-back={back}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY, moved: false };
          track(e);
        }}
        onPointerMove={track}
        onPointerLeave={release}
        onPointerCancel={release}
        onPointerUp={(e) => { if (e.pointerType !== "mouse") release(); }}
        onClick={(e) => {
          if (e.detail === 0 || !drag.current?.moved) setBack(!back);
          drag.current = null;
        }}
      >
        <span className="fan-lens" aria-hidden="true">
          <span className="fan-tilt" ref={pass}>
            <span className="fan-turn">
              <span className="fan-pass pass-face">
                <span className="pass-front">
                  <span className="pass-brand"><SymbolMark size={32} />AI Wars 2027</span>
                  <span className="pass-seal"><SymbolMark size={34} /></span>
                  <span className="pass-title">
                    <span className="pass-tier">Tier 0{index + 1}</span>
                    <span className="pass-name font-display">{tier.label}</span>
                  </span>
                  <span className="pass-footer">
                    <span>Fan card</span>
                    <span className="pass-meter">
                      {TIERS.map((t, i) => <i key={t.key} data-lit={i <= index} />)}
                    </span>
                  </span>
                </span>
                <span className="pass-stub"><span>Preview</span><span className="pass-code" /></span>
                <span className="pass-foil" />
              </span>
              <span className="pass-back pass-face">
                <span className="pass-brand"><SymbolMark size={32} />AI Wars 2027</span>
                <span className="pass-hologram">
                  <svg className="pass-engraving" viewBox="-100 -100 200 200">
                    {Array.from({ length: 48 }, (_, i) =>
                      <ellipse key={i} rx="51" ry="92" transform={`rotate(${i * 3.75})`} />
                    )}
                  </svg>
                  <SymbolMark size={80} />
                </span>
                <span className="pass-footer">
                  <span>{tier.label} · 0{index + 1}</span>
                  <span>Fan card</span>
                </span>
                <span className="pass-foil" />
              </span>
            </span>
          </span>
        </span>
        <span className="pass-hint"><Rotate3d size={15} aria-hidden />{back ? "Show front" : "Flip card"}</span>
      </button>
    </div>
  );
}
