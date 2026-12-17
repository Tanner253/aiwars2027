"use client";

import { Gamepad2, Layers, Minus, Pause, Play, RotateCcw, Trophy, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { TEAMS } from "@/config/candidates";
import { useReducedMotion } from "@/lib/useReducedMotion";
import TeamBadge from "../TeamBadge";
import type { GameView } from "./GameProvider";
import { createRenderer, drop, height, newGame, step } from "./stack";
import "./game.css";

const BEST_KEY = "aiw27_scaleup_best";
const LAB_KEY = "aiw27_scaleup_lab";

type Screen = "ready" | "playing" | "over";
type Last = { score: number; layers: number; perfects: number; combo: number; reason: string; record: boolean };

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {}
};

export default function ScaleUp({ view, setView }: { view: GameView; setView: (v: GameView) => void }) {
  const reduced = useReducedMotion();
  const box = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef(newGame());
  const [screen, setScreen] = useState<Screen>("ready");
  const [labId, setLabId] = useState(() => read(LAB_KEY));
  const [best, setBest] = useState(() => Number(read(BEST_KEY)) || 0);
  const [last, setLast] = useState<Last | null>(null);
  const [paused, setPaused] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const lab = TEAMS.find((t) => t.id === labId) ?? TEAMS[0];
  const open = view === "open";
  const playing = screen === "playing";

  // A modal on phones, a non-modal floating window on larger screens.
  useEffect(() => {
    const el = box.current;
    if (!open || !el) {
      if (playing) setPaused(true);
      return;
    }
    const mobile = window.matchMedia("(max-width: 639px)");
    const sync = () => {
      el.close();
      if (mobile.matches) el.showModal();
      else el.show();
      el.focus({ preventScroll: true });
    };
    const suspend = () => { if (playing && document.hidden) setPaused(true); };
    sync();
    mobile.addEventListener("change", sync);
    document.addEventListener("visibilitychange", suspend);
    return () => {
      mobile.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", suspend);
      el.close();
    };
  }, [open, playing]);

  function start() {
    world.current = newGame();
    setLast(null);
    setPaused(false);
    setScreen("playing");
  }

  const resume = useCallback(() => {
    setPaused(false);
    box.current?.focus({ preventScroll: true });
  }, []);

  // Keep the canvas in sync with orientation and pixel density. Paused or minimized
  // runs have no active animation loop.
  useEffect(() => {
    const cv = canvas.current;
    if (!open || !playing || paused || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const renderer = createRenderer();
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const { width, height } = cv.getBoundingClientRect();
      cv.width = Math.round(width * dpr);
      cv.height = Math.round(height * dpr);
      renderer.resize(width, height, dpr);
    };
    const font = getComputedStyle(document.body).getPropertyValue("--ff-display").trim() || "Impact, sans-serif";
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    fit();

    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - prev) / 1000));
      prev = now;
      const w = world.current;
      step(w, dt);
      renderer.frame(ctx, w, lab, font, !reduced);
      if (w.over && (reduced || w.t - w.endedAt >= 1.1)) {
        setScreen("over");
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [open, playing, paused, reduced, lab]);

  function place() {
    const w = world.current;
    if (!playing || paused || drop(w, !reduced) !== "over") return;
    const record = w.score > best;
    if (record) {
      write(BEST_KEY, String(w.score));
      setBest(w.score);
    }
    setLast({ score: w.score, layers: height(w), perfects: w.perfects, combo: w.bestCombo, reason: w.overReason, record });
  }

  function key(e: KeyboardEvent) {
    const name = e.key.toLowerCase();
    if (name === "escape") setView("mini");
    else if (e.target instanceof HTMLButtonElement) return;
    else if (name === " " || name === "j" || name === "arrowdown") {
      if (!e.repeat) place();
    } else if (name === "enter" && !playing) start();
    else if (name === "enter" && paused) resume();
    else if (name === "p" && playing && !last) {
      if (paused) resume();
      else setPaused(true);
    } else return;
    e.preventDefault();
  }

  function beginDrag(e: PointerEvent<HTMLElement>) {
    if (window.innerWidth < 640 || !e.isPrimary || (e.target as Element).closest("button")) return;
    const r = box.current!.getBoundingClientRect();
    drag.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function move(e: PointerEvent<HTMLElement>) {
    if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    setPos({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y });
  }

  const score = playing ? world.current.score : best;
  if (!open) {
    return (
      <div className="scale-mini">
        <button type="button" onClick={() => setView("open")}>
          <Play size={16} fill="currentColor" aria-hidden />
          <span>Scale Up<small>{playing ? "Paused" : "Best"} · {score} pts</small></span>
        </button>
        <button className="scale-icon" onClick={() => setView("closed")} aria-label="Close game"><X size={17} /></button>
      </div>
    );
  }

  return (
    <dialog
      ref={box}
      aria-label="Scale Up"
      onKeyDown={key}
      onCancel={(e) => { e.preventDefault(); setView("mini"); }}
      style={pos ? { "--drag-x": pos.x + "px", "--drag-y": pos.y + "px" } as CSSProperties : undefined}
      className="scale-game"
    >
      <header onPointerDown={beginDrag} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
        <Gamepad2 aria-hidden size={21} />
        <strong>Scale Up</strong>
        <span className="scale-best"><Trophy size={14} aria-hidden />Best {best}</span>
        {playing && !paused && !last && (
          <button className="scale-icon" onClick={() => setPaused(true)} aria-label="Pause game"><Pause size={17} /></button>
        )}
        <button className="scale-icon" onClick={() => setView("mini")} aria-label="Minimize game"><Minus size={18} /></button>
        <button className="scale-icon" onClick={() => setView("closed")} aria-label="Close game"><X size={18} /></button>
      </header>

      {playing ? (
        <div className="scale-board">
          <canvas
            ref={canvas}
            onPointerDown={(e) => {
              if (e.isPrimary && e.button === 0) {
                box.current?.focus({ preventScroll: true });
                place();
              }
            }}
            aria-label="Drop the moving block on the stack. Click, tap, or press Space."
          />
          {paused ? (
            <div className="scale-paused">
              <h2 className="font-display">Paused</h2>
              <p>{score} {score === 1 ? "point" : "points"} · {height(world.current)} {height(world.current) === 1 ? "layer" : "layers"}</p>
              <button className="btn primary" onClick={resume}>
                <Play size={16} fill="currentColor" aria-hidden /> Resume
              </button>
            </div>
          ) : (
            <div className="scale-help">
              <span className="scale-pointer">Click or press <kbd>Space</kbd> to drop</span>
              <span className="scale-touch">Tap to drop</span>
            </div>
          )}
        </div>
      ) : (
        <div className="scale-scroll">
          <div className="scale-menu">
            {last ? (
              <div className="scale-results" role="status">
                <p className="eyebrow">{last.record ? "New personal best" : last.reason}</p>
                <h2 className="font-display">{last.score}<span>pts</span></h2>
                <dl>
                  <div><dt>Layers</dt><dd>{last.layers}</dd></div>
                  <div><dt>Perfects</dt><dd>{last.perfects}</dd></div>
                  <div><dt>Best combo</dt><dd>{last.combo}</dd></div>
                </dl>
              </div>
            ) : (
              <div className="scale-intro">
                <StackPreview color={lab.color} />
                <h2 className="font-display">Scale <span>Up</span></h2>
                <p>Stack the blocks. Overhanging edges fall away. Land three perfect drops in a row to widen the stack.</p>
              </div>
            )}
            <div className="scale-pick">
              <div><span className="eyebrow">Choose a lab</span><strong>{lab.name}</strong></div>
              <div className="scale-labs">
                {TEAMS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setLabId(t.id);
                      write(LAB_KEY, t.id);
                    }}
                    aria-label={t.name}
                    aria-pressed={t.id === lab.id}
                    title={t.name}
                  >
                    <TeamBadge c={t} size={28} />
                    <span>{t.school}</span>
                  </button>
                ))}
              </div>
            </div>
            <button className="btn primary scale-start" onClick={start}>
              {last ? <><RotateCcw size={17} aria-hidden />Play again</> : <><Play size={16} fill="currentColor" aria-hidden />Start game</>}
            </button>
            <div className="scale-help">
              <span className="scale-pointer"><kbd>Space</kbd> Drop · <kbd>P</kbd> Pause · <kbd>Esc</kbd> Minimize</span>
              <span className="scale-touch"><Layers size={14} aria-hidden /> Tap to drop · Perfect drops earn 2 points</span>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

// The lab's chosen color lights the top edges of the compute racks.
function StackPreview({ color }: { color: string }) {
  return (
    <svg className="scale-preview" viewBox="0 0 200 128" aria-hidden="true">
      <defs>
        <linearGradient id="rack-top" x2=".8" y2="1">
          <stop stopColor="#585c64"/><stop offset="1" stopColor="#1a1b1f"/>
        </linearGradient>
        <linearGradient id="rack-side" x1="0" x2="1">
          <stop stopColor="#343940"/><stop offset="1" stopColor="#101115"/>
        </linearGradient>
      </defs>
      {[2, 1, 0].map((index) => (
        <g key={index} transform={`translate(${index === 0 ? -7 : index === 1 ? 8 : 0} ${index * 25 + 5})`}>
          <path d="M22 24 97 44 173 24 V41 L97 64 22 42Z" fill="url(#rack-side)" stroke="#050509" strokeWidth="3"/>
          <path d="M97 44 173 24 V41 L97 64Z" fill="#131418"/>
          <path d="M22 24 97 2 173 24 97 47Z" fill="url(#rack-top)" stroke="#797c85" strokeWidth="1.5"/>
          <path d="M45 24 97 9 149 24 97 40Z" stroke="#16191f" fill="none"/>
          <path d="M22 25 97 48 173 25" stroke={index === 0 ? "#ff601c" : color} strokeWidth="2.8" fill="none"/>
          <path d="M28 35 52 42" stroke="#e1e2e3" strokeWidth="4" strokeDasharray="2 2"/>
          <path d="M76 50 91 54" stroke={color} strokeWidth="3" strokeDasharray="3 2"/>
          <path d="M107 54 166 36" stroke="#40444a" strokeWidth="6" strokeDasharray="2 2"/>
        </g>
      ))}
    </svg>
  );
}
