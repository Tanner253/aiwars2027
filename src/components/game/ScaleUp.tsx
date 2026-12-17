"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TEAMS } from "@/config/candidates";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { IconClose, IconMinus, IconStack } from "../icons";
import TeamBadge from "../TeamBadge";
import type { GameView } from "./GameProvider";
import { createRenderer, drop, height, newGame, step, type Kit, type World } from "./stack";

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
const displayFont = () => getComputedStyle(document.body).getPropertyValue("--ff-display").trim() || "Impact, sans-serif";

// The Scale Up game. Full screen on phones, a floating window on wider screens; minimizes to a pill
// so a run survives page changes. Best score is kept in this browser. Our own game and art.
export default function ScaleUp({ view, setView }: { view: GameView; setView: (v: GameView) => void }) {
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef(createRenderer());
  const world = useRef<World>(newGame());
  const [screen, setScreen] = useState<Screen>("ready");
  const [labId, setLabId] = useState(TEAMS[0].id);
  const [best, setBest] = useState(0);
  const [last, setLast] = useState<Last | null>(null);
  const [paused, setPaused] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [touch, setTouch] = useState(false);
  const lab = TEAMS.find((t) => t.id === labId) ?? TEAMS[0];
  const kitRef = useRef<Kit>(lab);
  kitRef.current = lab;
  const open = view === "open";

  useEffect(() => {
    setBest(Number(read(BEST_KEY)) || 0);
    const t = read(LAB_KEY);
    if (t && TEAMS.some((x) => x.id === t)) setLabId(t);
    setTouch(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  // Phones play full screen: lock the page behind it while it's up.
  useEffect(() => {
    if (!open) {
      if (screen === "playing") setPaused(true);
      return;
    }
    box.current?.focus({ preventScroll: true });
    if (window.innerWidth >= 640) return;
    const html = document.documentElement;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = "";
    };
  }, [open, screen]);

  const fit = useCallback(() => {
    const cv = canvas.current;
    if (!cv) return null;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = cv.getBoundingClientRect();
    cv.width = Math.round(r.width * dpr);
    cv.height = Math.round(r.height * dpr);
    renderer.current.resize(r.width, r.height, dpr);
    return cv.getContext("2d");
  }, []);

  // A still frame of the stack behind the menus.
  useEffect(() => {
    if (!open || screen === "playing") return;
    const draw = () => {
      const ctx = fit();
      if (ctx) renderer.current.frame(ctx, world.current, kitRef.current, displayFont(), false, true);
    };
    draw();
    const ro = new ResizeObserver(draw);
    if (canvas.current) ro.observe(canvas.current);
    return () => ro.disconnect();
  }, [open, screen, labId, fit]);

  const start = useCallback(() => {
    world.current = newGame();
    setPaused(false);
    setScreen("playing");
    box.current?.focus({ preventScroll: true });
  }, []);

  // The game loop: runs only while the window is open, the tab is visible and play isn't paused.
  useEffect(() => {
    if (!open || screen !== "playing" || paused) return;
    let ctx = fit();
    if (!ctx) return;
    const font = displayFont();
    const ro = new ResizeObserver(() => (ctx = fit()));
    if (canvas.current) ro.observe(canvas.current);
    let raf = 0;
    let prev = performance.now();
    let ended = false;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (!document.hidden && ctx) {
        const w = world.current;
        step(w, dt);
        if (w.over && !ended) {
          ended = true;
          const record = w.score > (Number(read(BEST_KEY)) || 0);
          if (record) {
            write(BEST_KEY, String(w.score));
            setBest(w.score);
          }
          setLast({ score: w.score, layers: height(w), perfects: w.perfects, combo: w.bestCombo, reason: w.overReason, record });
          // Let the last block fall before the score card.
          setTimeout(() => setScreen("over"), 1100);
        }
        renderer.current.frame(ctx, w, kitRef.current, font, !reduced);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [open, screen, paused, reduced, fit]);

  const place = () => {
    if (screen === "playing" && !paused) drop(world.current, !reduced);
  };

  // Keyboard only while the game has focus, so the page scrolls normally otherwise.
  const key = (e: React.KeyboardEvent) => {
    const name = e.key.toLowerCase();
    if (name === " " || name === "j" || name === "arrowdown") {
      if (!e.repeat) place();
    } else if (name === "escape") setView("mini");
    else if (name === "enter" && screen !== "playing") start();
    else return;
    e.preventDefault();
  };

  // Tap or click anywhere on the stack to drop.
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    box.current?.focus({ preventScroll: true });
    place();
  };

  // Dragging the window by its title bar (wider screens only).
  const moveWindow = (e: React.PointerEvent) => {
    if (window.innerWidth < 640 || (e.target as HTMLElement).closest("button")) return;
    const r = box.current!.getBoundingClientRect();
    const dx = e.clientX - r.left;
    const dy = e.clientY - r.top;
    const move = (ev: PointerEvent) =>
      setPos({ x: Math.max(8, Math.min(window.innerWidth - r.width - 8, ev.clientX - dx)), y: Math.max(76, Math.min(window.innerHeight - 80, ev.clientY - dy)) });
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const live = screen === "playing" && !paused;
  const scoreNow = screen === "playing" ? world.current.score : null;

  return (
    <>
      {view === "mini" && (
        <div className="fixed bottom-4 right-4 z-[55] mb-[env(safe-area-inset-bottom)] flex items-center gap-1 rounded-full border border-edge bg-night/95 py-1 pl-1 pr-1.5 text-snow shadow-hard backdrop-blur-md">
          <button type="button" onClick={() => setView("open")} className="flex items-center gap-2.5 rounded-full py-1.5 pl-2 pr-3 hover:bg-plate">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-royal text-lg text-snow">
              <IconStack />
            </span>
            <span className="text-left leading-tight">
              <span className="block font-display text-[15px] tracking-[-0.01em]">Scale Up</span>
              <span className="block font-narrow text-[11px] font-bold uppercase tracking-[0.06em] text-snow/60">
                {scoreNow !== null ? `Paused · ${scoreNow} pts` : `Best ${best} pts`} · <span className="text-sky">Resume</span>
              </span>
            </span>
          </button>
          <button type="button" onClick={() => setView("closed")} aria-label="Close the game" className="rounded-full p-2 text-snow/60 hover:bg-plate hover:text-snow">
            <IconClose />
          </button>
        </div>
      )}

      <div
        ref={box}
        role="dialog"
        aria-label="Scale Up"
        tabIndex={-1}
        hidden={!open}
        onKeyDown={key}
        style={pos ? { left: pos.x, top: pos.y, right: "auto", bottom: "auto" } : undefined}
        className="fixed inset-0 z-[55] flex flex-col overflow-hidden bg-plate-2 text-snow outline-none sm:inset-auto sm:bottom-4 sm:right-4 sm:h-[min(680px,calc(100dvh-96px))] sm:w-[420px] sm:rounded-lg sm:border sm:border-edge sm:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9),0_0_0_1px_rgba(109,53,255,0.35)]"
      >
        <div
          onPointerDown={moveWindow}
          className="flex shrink-0 select-none items-center gap-2.5 border-b border-edge bg-gradient-to-b from-plate-2 to-plate px-3 pb-2 pt-[max(8px,env(safe-area-inset-top))] sm:cursor-grab sm:active:cursor-grabbing"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-royal text-base text-snow">
            <IconStack />
          </span>
          <span className="font-display text-lg tracking-[-0.01em]">Scale Up</span>
          <span className="ml-auto rounded-md border border-edge bg-plate-2 px-2 py-1 font-narrow text-[11px] font-bold uppercase tracking-[0.06em] text-snow/60">
            Best <span className="text-sky">{best}</span>
          </span>
          <button type="button" onClick={() => setView("mini")} aria-label="Minimize the game" className="rounded-md p-1.5 text-snow/70 hover:bg-plate hover:text-snow">
            <IconMinus />
          </button>
          <button type="button" onClick={() => setView("closed")} aria-label="Close the game" className="rounded-md p-1.5 text-snow/70 hover:bg-plate hover:text-snow">
            <IconClose />
          </button>
        </div>

        <div className="relative min-h-0 flex-1 touch-none select-none" onPointerDown={onDown}>
          <canvas ref={canvas} className="absolute inset-0 h-full w-full" />

          {live && (
            <div className="pointer-events-none absolute bottom-[max(10px,env(safe-area-inset-bottom))] left-0 right-0 text-center font-narrow text-[11px] font-bold uppercase tracking-[0.07em] text-snow/50">
              {touch ? "Tap to drop the block" : "Click or press Space to drop"}
            </div>
          )}

          {screen !== "playing" && (
            <div className="absolute inset-0 overflow-y-auto bg-gradient-to-b from-night/10 via-night/70 to-night/95">
              <div className="flex min-h-full flex-col justify-end gap-4 p-4 sm:p-5">
                {screen === "over" && last ? (
                  <div className="text-center">
                    <div className="font-narrow text-xs font-bold uppercase tracking-[0.11em] text-snow/75">{last.reason}</div>
                    <div className="mt-1 font-display text-[64px] leading-none tracking-[-0.02em] text-sky">
                      {last.score}
                      <span className="ml-2 text-2xl text-snow/70">pts</span>
                    </div>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      {[
                        ["Layers", String(last.layers)],
                        ["Perfects", String(last.perfects)],
                        ["Best combo", String(last.combo)],
                        ["Best", String(best)],
                      ].map(([k, v]) => (
                        <span key={k} className="rounded-md border border-edge bg-night/80 px-3 py-1.5 font-narrow text-xs font-bold uppercase tracking-[0.06em]">
                          <span className="text-snow/55">{k}</span> <span className="text-sky">{v}</span>
                        </span>
                      ))}
                    </div>
                    {last.record && (
                      <div className="mx-auto mt-3 w-fit rounded-sm bg-royal px-2.5 py-1 font-narrow text-xs font-bold uppercase tracking-[0.08em] text-snow shadow-hard-sm">New personal best</div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-end gap-4">
                    <TeamBadge c={lab} size={92} />
                    <div className="min-w-0 pb-1">
                      <div className="font-narrow text-[11px] font-bold uppercase tracking-[0.12em] text-sky">Signature game</div>
                      <div className="font-display text-[42px] leading-[0.9] tracking-[-0.02em]">Scale Up</div>
                      <p className="mt-1.5 text-sm text-snow/80">Stack compute as high as you can. Whatever hangs over the edge gets cut. Land three perfects in a row and the stack grows back.</p>
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-edge bg-night/85 p-3">
                  <div className="mb-2 flex items-center justify-between font-narrow text-[11px] font-bold uppercase tracking-[0.08em]">
                    <span className="text-snow/55">Your lab</span>
                    <span className="truncate pl-2 text-snow">{lab.name}</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {TEAMS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setLabId(t.id);
                          write(LAB_KEY, t.id);
                        }}
                        aria-label={t.name}
                        aria-pressed={t.id === labId}
                        className={`flex min-w-0 flex-col items-center gap-1 rounded-md border px-1 py-1.5 transition ${
                          t.id === labId ? "border-sky bg-royal/25" : "border-transparent bg-plate hover:bg-plate-2"
                        }`}
                      >
                        <TeamBadge c={t} size={26} />
                        <span className="w-full truncate text-center font-narrow text-[10.5px] font-bold uppercase tracking-[0.03em]">{t.school}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={start}
                  className="w-full rounded-xl bg-royal py-4 font-display text-2xl tracking-[-0.01em] text-snow shadow-hard transition hover:brightness-110 active:scale-[0.99]"
                >
                  {screen === "over" ? "Run it again" : "Start training"}
                </button>

                <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 pb-[env(safe-area-inset-bottom)] font-narrow text-[11px] font-bold uppercase tracking-[0.06em] text-snow/55">
                  {touch ? (
                    <>
                      <span>Tap to drop</span>
                      <span>Perfect = +2</span>
                      <span>3 in a row grows it</span>
                    </>
                  ) : (
                    <>
                      <span>
                        <Kbd>Space</Kbd> drop
                      </span>
                      <span>
                        <Kbd>Enter</Kbd> start
                      </span>
                      <span>
                        <Kbd>Esc</Kbd> minimize
                      </span>
                      <span>Perfect = +2</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {screen === "playing" && paused && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-night/75 backdrop-blur-sm">
              <div className="font-narrow text-xs font-bold uppercase tracking-[0.12em] text-sky">Paused</div>
              <div className="font-display text-5xl">Checkpoint saved</div>
              <button type="button" onClick={() => setPaused(false)} className="rounded-xl bg-royal px-10 py-3 font-display text-xl tracking-[-0.01em] text-snow shadow-hard">
                Resume
              </button>
            </div>
          )}
        </div>
        <div className="sr-only" aria-live="polite">
          {screen === "over" && last ? `${last.reason}. ${last.score} points, ${last.layers} layers, best ${best}.` : ""}
        </div>
      </div>
    </>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="mr-1 inline-block min-w-[22px] rounded border border-edge bg-plate-2 px-1.5 py-0.5 text-center font-narrow text-[11px] text-snow">{children}</kbd>;
}
