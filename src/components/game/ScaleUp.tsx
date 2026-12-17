"use client";

import { ArrowUpRight, Gamepad2, Layers, Minus, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { TEAMS } from "@/config/candidates";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { createAudio } from "../war/audio";
import { useRankedRun, ScoreEntry } from "../scores/ScoreEntry";
import type { GameView } from "./GameProvider";
import { drop, height, MAX_DROPS, MAX_RUN_TICKS, newGame, step } from "./stack";
import { draw, PALETTE, preview } from "./scene";
import "./game.css";

const BEST_KEY = "aiw27_scaleup_best";
const LAB_KEY = "aiw27_scaleup_lab";

type Screen = "ready" | "playing" | "over";
type Last = { score: number; layers: number; perfects: number; combo: number; reason: string; record: boolean; pilot: number };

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
  const pilot = TEAMS.indexOf(lab);
  const ranked = useRankedRun("scale", pilot);
  const inputs = useRef<number[]>([]);
  const [localOnly, setLocalOnly] = useState(false);
  const light = PALETTE[pilot];
  const open = view === "open";
  const audio = useRef<ReturnType<typeof createAudio> | null>(null);
  const [sound, setSound] = useState(false);
  const [combo, setCombo] = useState(0);
  const bestAtStart = useRef(best);
  const [liveScore, setLiveScore] = useState(0);

  useEffect(() => () => {
    audio.current?.dispose();
    audio.current = null;
  }, []);
  useEffect(() => {
    if (paused || !open) audio.current?.disable();
  }, [paused, open]);
  function enableSound() {
    audio.current ??= createAudio();
    audio.current.enable();
  }
  function toggleSound() {
    if (sound) audio.current?.disable();
    else {
      enableSound();
      audio.current?.play("select");
    }
    setSound(!sound);
    box.current?.focus({ preventScroll: true });
  }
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
    ranked.start();
    inputs.current = [];
    setLocalOnly(false);
    world.current = newGame();
    if (sound) {
      enableSound();
      audio.current?.play("launch");
    }
    bestAtStart.current = best;
    setCombo(0);
    setLiveScore(0);
    setLast(null);
    setPaused(false);
    setScreen("playing");
  }

  function resume() {
    if (sound) enableSound();
    setPaused(false);
    box.current?.focus({ preventScroll: true });
  }

  // Keep the canvas in sync with orientation and pixel density. Paused or minimized
  // runs have no active animation loop.
  useEffect(() => {
    const cv = canvas.current;
    if (!open || !playing || paused || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let width = 0, height = 0;
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      ({ width, height } = cv.getBoundingClientRect());
      cv.width = Math.round(width * dpr);
      cv.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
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
      if (width > 0 && height > 0) draw(ctx, width, height, w, light, lab.id === "google" ? "GOOG" : lab.abbr, !reduced);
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
  }, [open, playing, paused, reduced, lab, light]);

  function place() {
    const w = world.current;
    const trace = inputs.current;
    if (!playing || paused || w.over || w.tick <= (trace[trace.length - 1] ?? 0)) return;
    const event = drop(w, !reduced);
    if (!event) return;
    // A very long session can still beat this device's record.
    const eligible = trace.length < MAX_DROPS && w.tick <= MAX_RUN_TICKS;
    if (eligible) trace.push(w.tick);
    else setLocalOnly(true);
    if (event === "over") {
      if (eligible) ranked.finish(trace, w.score);
      const record = w.score > bestAtStart.current;
      audio.current?.play(record ? "finish" : "close");
      setLast({ score: w.score, layers: height(w), perfects: w.perfects, combo: w.bestCombo, reason: w.overReason, record, pilot });
      return;
    }
    const prevScore = w.score - (event === "perfect" ? 2 : 1);
    const newBest = bestAtStart.current > 0 && prevScore <= bestAtStart.current && w.score > bestAtStart.current;
    const milestone = Math.floor(prevScore / 10) < Math.floor(w.score / 10);
    if (newBest || milestone) {
      w.award = { text: newBest ? "New best!" : `${Math.floor(w.score / 10) * 10} points!`, at: w.t };
    }
    audio.current?.play(newBest || milestone || w.combo === 3 ? "finish" : event === "perfect" ? "select" : "hit");
    if (w.score > best) {
      write(BEST_KEY, String(w.score));
      setBest(w.score);
    }
    setCombo(w.combo);
    setLiveScore(w.score);
  }

  function key(e: KeyboardEvent) {
    const name = e.key.toLowerCase();
    if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
    if (name === "escape") setView("mini");
    else if ((e.target as HTMLElement).closest("a, button")) return;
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

  const score = playing ? liveScore : best;
  const beatRecord = bestAtStart.current > 0 && score <= bestAtStart.current;
  const goal = beatRecord ? bestAtStart.current + 1 : (Math.floor(score / 10) + 1) * 10;
  const progress = beatRecord ? score / goal : score % 10 / 10;
  if (!open) {
    return (
      <div className="scale-mini">
        <button type="button" onClick={() => { if (sound && !playing) enableSound(); setView("open"); }}>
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
      style={{ "--pilot-light": light, "--pilot-index": pilot, ...(pos && { "--drag-x": pos.x + "px", "--drag-y": pos.y + "px" }) } as CSSProperties}
      className="scale-game"
    >
      <header onPointerDown={beginDrag} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
        <Gamepad2 aria-hidden size={21} />
        <strong>Scale Up</strong>
        <span className="scale-best"><Trophy size={14} aria-hidden />Best {best}</span>
        <button className="scale-icon" onClick={toggleSound} aria-label="Game sound" aria-pressed={sound}>
          {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
        </button>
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
          <div className="scale-hud">
            <div className="scale-hud-pilot">
              <div className="scale-portrait" />
              <span>{lab.school}</span>
            </div>
            <div className="scale-streak" data-full={combo >= 3}>
              <b>{combo > 0 ? `×${combo}` : "Combo"}</b>
              <span>{[1,2,3].map(i => <i key={i} data-on={combo >= i} />)}</span>
              {combo > 0 && <small>{combo >= 3 ? "Boost" : `${3 - combo} to boost`}</small>}
            </div>
          </div>
          <div className="scale-goal" data-record={beatRecord}>
            <span>{localOnly ? "Local run" : beatRecord ? `Beat ${bestAtStart.current}` : `Goal ${goal}`}</span>
            <div><i style={{ transform: `scaleX(${progress})` }} /></div>
          </div>
          <div className="sr-only" role="status">
            {score} {score === 1 ? "point" : "points"}, {combo} consecutive perfect {combo === 1 ? "drop" : "drops"}.
          </div>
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
          <div className="scale-menu" data-finished={!!last}>
            {last ? (
              <div className="scale-results" role="status">
                <div className="scale-portrait" aria-hidden="true" style={{ "--pilot-index": last.pilot, "--pilot-light": PALETTE[last.pilot] } as CSSProperties} />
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
                <StackPreview light={light} reduced={reduced} />
                <h2><ArcadeLogo /></h2>
              </div>
            )}
            {last ? (
              localOnly ? <p className="scale-rule">This run exceeded the ranked limit. Your personal best stays on this device.</p>
                : <ScoreEntry run={ranked} />
            ) : <p className="scale-rule">Stack the blocks. Overhangs fall away. Land <strong>3 perfect drops</strong> in a row to widen your stack.</p>}
            <div className="scale-pick">
              <div>
                <span className="eyebrow">{last ? "Next pilot" : "Select pilot"}</span>
                <strong>{lab.name}</strong>
                {(!last || localOnly) && (
                  <Link href="/leaderboards/?game=scale" className="scale-ranks" onClick={() => setView("closed")}>
                    <Trophy size={13} aria-hidden />Leaderboard<ArrowUpRight size={13} aria-hidden />
                  </Link>
                )}
              </div>
              <div className="scale-labs">
                {TEAMS.map((t, index) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      if (sound) enableSound();
                      audio.current?.play("select");
                      setLabId(t.id);
                      write(LAB_KEY, t.id);
                    }}
                    aria-label={t.name}
                    aria-pressed={t.id === lab.id}
                    onPointerEnter={(e) => { if (e.pointerType === "mouse") audio.current?.play("hover"); }}
                    title={t.name}
                  >
                    <span className="scale-portrait" style={{ "--pilot-index": index } as CSSProperties} />
                    <span>{t.school}</span>
                  </button>
                ))}
              </div>
            </div>
            <button className="btn primary scale-start" onClick={start} aria-label={last ? "Play again" : "Start game"}>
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

function StackPreview({ light, reduced }: { light: string; reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext("2d");
    if (!cv || !c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let raf = 0, width = 0, height = 0;
    const frame = (ms: number) => {
      if (width > 0 && height > 0) preview(c, width, height, reduced ? .5 : ms / 1000, light);
      if (!reduced) raf = requestAnimationFrame(frame);
    };
    const ro = new ResizeObserver(() => {
      ({width,height} = cv.getBoundingClientRect());
      cv.width = Math.round(width*dpr);
      cv.height = Math.round(height*dpr);
      c.setTransform(dpr,0,0,dpr,0,0);
      if (reduced) frame(0);
    });
    ro.observe(cv);
    if (!reduced) raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [light, reduced]);
  return <canvas className="scale-preview" ref={ref} aria-hidden="true" />;
}

function ArcadeLogo() {
  return (
    <svg viewBox="0 0 704 146" role="img" aria-label="Scale Up" fillRule="evenodd" strokeLinejoin="round">
      <defs>
        <linearGradient id="scale-steel" x2="0" y2="1">
          <stop stopColor="#c3faff" /><stop offset=".14" stopColor="#fff" />
          <stop offset=".48" stopColor="#ebf9ff" /><stop offset=".49" stopColor="#8eaff9" />
          <stop offset=".85" stopColor="#fff" /><stop offset="1" stopColor="#9fedff" />
        </linearGradient>
        <linearGradient id="scale-gold" x2="0" y2="1">
          <stop stopColor="#ffffaf" /><stop offset=".2" stopColor="#ffe934" />
          <stop offset=".52" stopColor="#ffdd00" /><stop offset=".53" stopColor="#ff9e02" /><stop offset="1" stopColor="#ff6200" />
        </linearGradient>
        <path id="scale-letters" d="M90 0H19L2 18V49L17 63H58V81H1V110H72L90 93V54L74 41H33V26H76L90 9Z M192 0H118L100 17V92L119 110H187V81H134V28H182Z M192 110 221 11 233 0H274L291 110H256L254 92H231L226 110ZM236 68H252L248 32H245Z M300 0H334V81H381L373 110H300Z M383 0H472L464 28H417V42H457V67H417V82H471L463 110H383Z" />
        <path id="scale-up" d="M495 0H529V81H552V0H586V93L568 110H512L495 94Z M596 0H667L685 17V66L666 83H630V110H596ZM630 27V55H648L653 50V32L648 27Z" />
        <g id="scale-ink"><use href="#scale-letters"/><use href="#scale-up"/></g>
      </defs>
      <g transform="translate(42 11) skewX(-15) scale(.95 1)">
        <use href="#scale-ink" y="12" stroke="#07092e" strokeWidth="20" />
        <use href="#scale-ink" y="10" stroke="#fc257d" strokeWidth="14" />
        <use href="#scale-ink" stroke="#08092a" strokeWidth="15" />
        <use href="#scale-letters" y="3" fill="#3975c9" />
        <use href="#scale-letters" fill="url(#scale-steel)" stroke="#fff" strokeWidth="1.5" />
        <use href="#scale-up" fill="url(#scale-gold)" stroke="#fff69d" strokeWidth="1.5" />
      </g>
    </svg>
  );
}
