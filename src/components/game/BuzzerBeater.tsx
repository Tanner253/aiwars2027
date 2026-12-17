"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TEAMS } from "@/config/candidates";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { IconBasketball, IconClose, IconMinus } from "../icons";
import TeamBadge from "../TeamBadge";
import type { GameView } from "./GameProvider";
import { ANGLE_MAX, ANGLE_MIN, createRenderer, kitFor, newGame, shoot, step, type Aim, type World } from "./hoops";

const BEST_KEY = "aiw27_buzzer_best";
const TEAM_KEY = "aiw27_buzzer_team";

type Screen = "ready" | "playing" | "over";
type Last = { score: number; makes: number; shots: number; streak: number; reason: string; record: boolean };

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
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// The Buzzer Beater game. Full screen on phones, a floating window on wider screens; minimizes to
// a pill so a game survives page changes. Best score is kept in this browser. Our own game and art.
export default function BuzzerBeater({ view, setView }: { view: GameView; setView: (v: GameView) => void }) {
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef(createRenderer());
  const world = useRef<World>(newGame());
  // Aim: set by dragging back from anywhere on the court, or with the arrow keys.
  const aim = useRef<Aim>({ angle: 0.95, power: 0.62 });
  const aiming = useRef(false);
  const keys = useRef({ up: false, down: false, left: false, right: false });
  const drag = useRef<{ id: number; x0: number; y0: number } | null>(null);
  const [screen, setScreen] = useState<Screen>("ready");
  const [teamId, setTeamId] = useState(TEAMS[0].id);
  const [best, setBest] = useState(0);
  const [last, setLast] = useState<Last | null>(null);
  const [paused, setPaused] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [touch, setTouch] = useState(false);
  const team = TEAMS.find((t) => t.id === teamId) ?? TEAMS[0];
  const kitRef = useRef(kitFor(team));
  kitRef.current = kitFor(team);
  const open = view === "open";

  useEffect(() => {
    setBest(Number(read(BEST_KEY)) || 0);
    const t = read(TEAM_KEY);
    if (t && TEAMS.some((x) => x.id === t)) setTeamId(t);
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

  // Canvas sizing.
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

  // A still frame of the court behind the menus.
  useEffect(() => {
    if (!open || screen === "playing") return;
    const draw = () => {
      const ctx = fit();
      if (ctx) renderer.current.frame(ctx, world.current, kitRef.current, displayFont(), false, null, screen === "over");
    };
    draw();
    const ro = new ResizeObserver(draw);
    if (canvas.current) ro.observe(canvas.current);
    return () => ro.disconnect();
  }, [open, screen, teamId, fit]);

  const start = useCallback(() => {
    world.current = newGame();
    aiming.current = false;
    keys.current = { up: false, down: false, left: false, right: false };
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
        const k = keys.current;
        if (k.up || k.down || k.left || k.right) {
          aiming.current = true;
          aim.current.angle = clamp(aim.current.angle + (Number(k.up) - Number(k.down)) * 0.9 * dt, ANGLE_MIN, ANGLE_MAX);
          aim.current.power = clamp(aim.current.power + (Number(k.right) - Number(k.left)) * 0.45 * dt, 0, 1);
        }
        const w = world.current;
        const ev = step(w, dt, !reduced);
        if (ev === "over" && !ended) {
          ended = true;
          const record = w.score > (Number(read(BEST_KEY)) || 0);
          if (record) {
            write(BEST_KEY, String(w.score));
            setBest(w.score);
          }
          setLast({ score: w.score, makes: w.makes, shots: w.shots, streak: w.bestStreak, reason: w.overReason, record });
          // Let the final shot land on screen before the score card.
          setTimeout(() => setScreen("over"), 1400);
        }
        renderer.current.frame(ctx, w, kitRef.current, font, !reduced, aiming.current ? aim.current : null);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [open, screen, paused, reduced, fit]);

  const fire = () => {
    if (shoot(world.current, aim.current) && drag.current) aiming.current = false;
  };

  // Keyboard only while the game has focus, so the page scrolls normally otherwise.
  const key = (e: React.KeyboardEvent, down: boolean) => {
    const k = keys.current;
    const name = e.key.toLowerCase();
    if (name === "arrowup" || name === "w") k.up = down;
    else if (name === "arrowdown" || name === "s") k.down = down;
    else if (name === "arrowleft" || name === "a") k.left = down;
    else if (name === "arrowright" || name === "d") k.right = down;
    else if (name === " " || name === "j") {
      if (down && !e.repeat && screen === "playing" && !paused) {
        aiming.current = true;
        fire();
      }
    } else if (name === "escape" && down) setView("mini");
    else if (name === "enter" && down && screen !== "playing") start();
    else return;
    e.preventDefault();
  };

  // Touch and mouse: drag back from anywhere on the court, like a slingshot, and let go to shoot.
  const onDown = (e: React.PointerEvent) => {
    if (screen !== "playing" || paused || (e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY };
    box.current?.focus({ preventScroll: true });
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const px = d.x0 - e.clientX;
    const py = d.y0 - e.clientY;
    const len = Math.hypot(px, py);
    if (len < 10) return;
    const r = canvas.current!.getBoundingClientRect();
    aim.current = { angle: clamp(Math.atan2(-py, px), ANGLE_MIN, ANGLE_MAX), power: clamp(len / (0.36 * Math.min(r.width, r.height)), 0, 1) };
    aiming.current = true;
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const moved = Math.hypot(d.x0 - e.clientX, d.y0 - e.clientY) >= 10;
    if (moved && e.type === "pointerup") fire();
    drag.current = null;
    aiming.current = false;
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
        <div className="fixed bottom-4 right-4 z-[55] text-snow mb-[env(safe-area-inset-bottom)] flex items-center gap-1 rounded-full border border-edge bg-night/95 py-1 pl-1 pr-1.5 shadow-hard backdrop-blur-md">
          <button type="button" onClick={() => setView("open")} className="flex items-center gap-2.5 rounded-full py-1.5 pl-2 pr-3 hover:bg-plate/10">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-royal text-lg text-snow">
              <IconBasketball />
            </span>
            <span className="text-left leading-tight">
              <span className="block font-display font-black text-[15px] tracking-[-0.01em]">Buzzer Beater</span>
              <span className="block font-narrow text-[11px] font-bold uppercase tracking-[0.06em] text-snow/60">
                {scoreNow !== null ? `Paused · ${scoreNow} pts` : `Best ${best} pts`} · <span className="text-sky">Resume</span>
              </span>
            </span>
          </button>
          <button type="button" onClick={() => setView("closed")} aria-label="Close the game" className="rounded-full p-2 text-snow/60 hover:bg-plate/10 hover:text-snow">
            <IconClose />
          </button>
        </div>
      )}

      <div
        ref={box}
        role="dialog"
        aria-label="Buzzer Beater"
        tabIndex={-1}
        hidden={!open}
        onKeyDown={(e) => key(e, true)}
        onKeyUp={(e) => key(e, false)}
        style={pos ? { left: pos.x, top: pos.y, right: "auto", bottom: "auto" } : undefined}
        className="fixed inset-0 z-[55] text-snow flex flex-col overflow-hidden bg-plate-2 outline-none sm:inset-auto sm:bottom-4 sm:right-4 sm:h-[min(680px,calc(100dvh-96px))] sm:w-[420px] sm:rounded-lg sm:border sm:border-edge sm:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,166,43,0.15)]"
      >
        <div
          onPointerDown={moveWindow}
          className="flex shrink-0 select-none items-center gap-2.5 border-b border-edge bg-gradient-to-b from-plate-2 to-plate px-3 pb-2 pt-[max(8px,env(safe-area-inset-top))] sm:cursor-grab sm:active:cursor-grabbing"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-royal text-base text-snow">
            <IconBasketball />
          </span>
          <span className="font-display font-black text-lg tracking-[-0.01em]">Buzzer Beater</span>
          <span className="ml-auto rounded-md border border-edge bg-plate-2 px-2 py-1 font-narrow text-[11px] font-bold uppercase tracking-[0.06em] text-snow/60">
            Best <span className="text-sky">{best}</span>
          </span>
          <button type="button" onClick={() => setView("mini")} aria-label="Minimize the game" className="rounded-md p-1.5 text-snow/70 hover:bg-plate/10 hover:text-snow">
            <IconMinus />
          </button>
          <button type="button" onClick={() => setView("closed")} aria-label="Close the game" className="rounded-md p-1.5 text-snow/70 hover:bg-plate/10 hover:text-snow">
            <IconClose />
          </button>
        </div>

        <div className="relative min-h-0 flex-1 touch-none select-none" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <canvas ref={canvas} className="absolute inset-0 h-full w-full" />

          {live && (
            <div className="pointer-events-none absolute bottom-[max(10px,env(safe-area-inset-bottom))] left-0 right-0 text-center font-narrow text-[11px] font-bold uppercase tracking-[0.07em] text-snow/50">
              {touch ? "Drag back · let go to shoot" : "Drag back and let go · or ↑↓ ←→ and Space"}
            </div>
          )}

          {screen !== "playing" && (
            <div className="absolute inset-0 overflow-y-auto bg-gradient-to-b from-night/20 via-night/70 to-night/95">
              <div className="flex min-h-full flex-col justify-end gap-4 p-4 sm:p-5">
                {screen === "over" && last ? (
                  <div className="text-center">
                    <div className={`font-narrow text-xs font-bold uppercase tracking-[0.11em] ${last.reason === "Buzzer beater!" ? "text-down-hot" : "text-snow/75"}`}>{last.reason}</div>
                    <div className="text-sky mt-1 font-display font-black text-[64px] leading-none tracking-[-0.01em]">
                      {last.score}
                      <span className="ml-2 text-2xl text-snow/70 [text-shadow:none]">pts</span>
                    </div>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      {[
                        ["Makes", `${last.makes}/${last.shots}`],
                        ["Best streak", String(last.streak)],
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
                    <TeamBadge c={team} size={92} />
                    <div className="min-w-0 pb-1">
                      <div className="font-narrow text-[11px] font-bold uppercase tracking-[0.12em] text-sky">Signature game</div>
                      <div className="font-display font-black text-[42px] leading-[0.9] tracking-[-0.01em]">Buzzer Beater</div>
                      <p className="mt-1.5 text-sm text-snow/80">Sixty seconds on the clock. Every shot from a new spot. Stack swishes, get hot, and beat the buzzer.</p>
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-edge bg-night/85 p-3">
                  <div className="mb-2 flex items-center justify-between font-narrow text-[11px] font-bold uppercase tracking-[0.08em]">
                    <span className="text-snow/55">Your team</span>
                    <span className="truncate pl-2 text-snow">{team.name}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {TEAMS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setTeamId(t.id);
                          write(TEAM_KEY, t.id);
                        }}
                        aria-label={t.name}
                        aria-pressed={t.id === teamId}
                        className={`flex min-w-0 flex-col items-center gap-1 rounded-md border px-1 py-1.5 transition ${
                          t.id === teamId ? "border-sky bg-royal/25" : "border-transparent bg-plate/[0.04] hover:bg-plate/10"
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
                  className="w-full rounded-xl bg-royal py-4 font-display font-black text-2xl tracking-[-0.01em] text-snow shadow-hard transition hover:bg-royal active:scale-[0.99]"
                >
                  {screen === "over" ? "Run it back" : "Tip off"}
                </button>

                <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 pb-[env(safe-area-inset-bottom)] font-narrow text-[11px] font-bold uppercase tracking-[0.06em] text-snow/55">
                  {touch ? (
                    <>
                      <span>Drag back to aim</span>
                      <span>Let go to shoot</span>
                      <span>Swish for +1</span>
                    </>
                  ) : (
                    <>
                      <span>
                        <Kbd>↑</Kbd>
                        <Kbd>↓</Kbd> angle
                      </span>
                      <span>
                        <Kbd>←</Kbd>
                        <Kbd>→</Kbd> power
                      </span>
                      <span>
                        <Kbd>Space</Kbd> shoot
                      </span>
                      <span>
                        <Kbd>Esc</Kbd> minimize
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {screen === "playing" && paused && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-night/75 backdrop-blur-sm">
              <div className="font-narrow text-xs font-bold uppercase tracking-[0.12em] text-sky">Paused</div>
              <div className="font-display font-black text-5xl ">Timeout</div>
              <button type="button" onClick={() => setPaused(false)} className="rounded-xl bg-royal px-10 py-3 font-display font-black text-xl tracking-[-0.01em] text-snow shadow-hard">
                Resume
              </button>
            </div>
          )}
        </div>
        <div className="sr-only" aria-live="polite">
          {screen === "over" && last ? `${last.reason}. ${last.score} points, ${last.makes} of ${last.shots}, best ${best}.` : ""}
        </div>
      </div>
    </>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="mr-1 inline-block min-w-[22px] rounded border border-edge bg-plate-2 px-1.5 py-0.5 text-center font-narrow text-[11px] text-snow">{children}</kbd>;
}
