"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Circle, Flag, Pause, Play, RotateCcw, Shield, Volume2, VolumeX, X } from "lucide-react";
import type { RaceSound } from "./audio";
import { TEAMS } from "@/config/candidates";
import { useRankedRun, ScoreEntry } from "../scores/ScoreEntry";
import { HZ, MAX_INPUTS, OVERDRIVE, RADIUS, SHIELDS, createRace, dragControl, gateDuration, gateX, stage, stepRace } from "./challenge";
import "./run.css";

export { gateX };

type Props = {
  pilot: number;
  onFrame: (progress:number, x:number, bank:number, flash:number, boost:number, damage:number) => void;
  audio: RaceSound;
  onExit: () => void;
};
const recordKey = "aiwars:overdrive:best:v1";
const position = (x: number) => (50 + x * 5.5) + "%";
const scoreText = (n: number) => String(n).padStart(4, "0");
const timeText = (tick: number) => Math.floor(tick / HZ / 60) + ":" + String(Math.floor(tick / HZ) % 60).padStart(2,"0");

function start(best = 0) {
  return { ...createRace(), best, paused:false, countdown:3 * HZ, fraction:0, inputs:[] as number[] };
}
type Flight = ReturnType<typeof start>;
type Drag = { id:number; from:number; origin:number; target:number };

export default function Run({ pilot, onFrame, audio, onExit }: Props) {
  const ranked = useRankedRun("race",pilot);
  const root = useRef<HTMLDivElement>(null);
  const actions = useRef({ onFrame, audio, onExit, ranked });
  const started = useRef(false);
  const flight = useRef(start());
  const [hud, display] = useState(() => ({ ...flight.current }));
  const held = useRef(new Map<string,number>());
  const drag = useRef<Drag | null>(null);
  const tap = useRef({ until:0, side:0 });
  const [pressed, press] = useState(0);
  const previous = useRef<number | null>(null);
  const pilotName = TEAMS[pilot]?.name ?? "Pilot";
  const { done } = hud;
  const countdown = Math.ceil(hud.countdown / HZ);
  const interrupt = done || hud.paused;
  const boosted = hud.streak >= OVERDRIVE;
  const level = stage(hud.gates);

  useEffect(() => { actions.current = { onFrame, audio, onExit, ranked }; }, [onFrame, audio, onExit, ranked]);

  function steer(key: string, direction: number) {
    if (direction) {
      held.current.set(key, direction);
      if (!flight.current.countdown) tap.current = { until:flight.current.tick + 3, side:direction };
    } else held.current.delete(key);
    press([...held.current.values()].at(-1) ?? 0);
  }
  function release() {
    drag.current = null;
    tap.current.until = 0;
    held.current.clear();
    press(0);
    previous.current = null;
  }
  function pause() {
    const state = flight.current;
    if (state.done) return;
    release();
    state.paused = !state.paused;
    actions.current.audio.rack.current?.pause(state.paused);
    display({ ...state });
    if (!state.paused) root.current?.focus({ preventScroll:true });
  }
  function retry() {
    release();
    const old = flight.current;
    const next = start(old.done ? Math.max(old.score, old.best) : old.best);
    const rack = actions.current.audio.rack.current;
    rack?.pause(false);
    rack?.drive(0,0,0);
    flight.current = next;
    actions.current.ranked.start();
    actions.current.onFrame(0,0,0,0,0,0);
    root.current?.style.setProperty("--pilot-x","50%");
    display({ ...next });
    root.current?.focus({ preventScroll:true });
  }
  function exit() {
    release();
    actions.current.onExit();
  }

  useEffect(() => {
    root.current?.focus({ preventScroll:true });
    if (!started.current) {
      started.current = true;
      actions.current.ranked.start();
      const initial = flight.current;
      try { initial.best = Math.max(0, Number(localStorage.getItem(recordKey)) || 0); } catch {}
      display({ ...initial });
      actions.current.onFrame(0,0,0,0,0,0);
    }

    function sample(f: Flight) {
      const log = f.inputs;
      const last = log.at(-1) ?? 0;
      const side = held.current.size ? [...held.current.values()].at(-1) : undefined;
      const control = side ?? (drag.current ? dragControl(drag.current.target) : f.tick < tap.current.until ? tap.current.side : 0);
      if (control === last || log.length >= MAX_INPUTS) return last;
      // Preserve responsive controls through the full nine minutes, even
      // during continuous 60 Hz drag motion. Only throttle sustained changes.
      if (log.length > 300 + f.tick * .7 && f.tick - log[log.length - 2] < 3) return last;
      log.push(f.tick,control);
      return control;
    }

    function crossing(f: Flight) {
      const { audio, ranked } = actions.current;
      const rack = audio.rack.current;
      if (!f.lastPoints && f.gateTick === 0) rack?.play("damage");
      if (f.done) {
        if (f.score > f.best) {
          try { localStorage.setItem(recordKey, String(f.score)); } catch {}
        }
        rack?.play("finish");
        release();
        ranked.finish(f.inputs, f.score);
      } else if (f.streak === OVERDRIVE) rack?.play("boost");
      else if (f.lastPoints) rack?.play(f.perfect ? "perfect" : "ring");
    }

    let frame = 0;
    function animate(now: number) {
      frame = requestAnimationFrame(animate);
      const f = flight.current;
      if (f.paused || f.done) return;
      const ms = previous.current === null ? 0 : Math.max(0,Math.min(f.countdown ? 250 : 100,now - previous.current));
      previous.current = now;
      f.fraction += ms * HZ / 1000;
      let redraw = false;
      // Fixed ticks keep every crossing and control identical to server replay.
      while (f.fraction >= 1 && !f.done) {
        f.fraction--;
        if (f.countdown) {
          if (--f.countdown % HZ === 0) {
            actions.current.audio.rack.current?.play(f.countdown ? "fire" : "launch");
            redraw = true;
          }
          continue;
        }
        stepRace(f,sample(f));
        if (f.gateTick === 0 || f.done) {
          crossing(f);
          redraw = true;
        }
        if (f.tick % HZ === 0 || f.tick === 24) redraw = true;
      }
      const progress = f.gates + f.gateTick / gateDuration(f.gates);
      actions.current.audio.rack.current?.drive(f.countdown || f.done ? 0 : stage(f.gates),f.bank,f.boost);
      actions.current.onFrame(progress, f.x, f.bank, f.flash, f.boost, f.damage);
      root.current?.style.setProperty("--pilot-x", position(f.x));
      if (redraw) display({ ...f });
    }
    function blur() {
      if (!flight.current.paused && !flight.current.done) pause();
    }
    function visibility() { if (document.hidden) blur(); }
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target instanceof Element && e.target.closest("input,textarea,select,form,[contenteditable=true]"))) return;
      const f = flight.current;
      const direction = e.code==="ArrowLeft" || e.code==="KeyA" ? -1 : e.code==="ArrowRight" || e.code==="KeyD" ? 1 : 0;
      if (direction && !f.done && !f.paused) {
        e.preventDefault();
        if (!e.repeat) steer(e.code, e.type === "keyup" ? 0 : direction);
        return;
      }
      if (e.type !== "keydown" || e.repeat) return;
      if (e.code === "Escape") { e.preventDefault(); exit(); return; }
      if (e.code === "KeyM" && !f.done && !f.paused) { e.preventDefault(); actions.current.audio.toggle(); return; }
      if ((e.code === "Space" || e.code === "Enter") && e.target instanceof Element && e.target.closest("a,button")) return;
      if (!f.done && (e.code === "KeyP" || e.code === "Space")) { e.preventDefault(); pause(); }
      if (e.code === "Enter" && f.done) { e.preventDefault(); retry(); }
    }
    window.addEventListener("keydown",key);
    window.addEventListener("keyup",key);
    window.addEventListener("blur",blur);
    document.addEventListener("visibilitychange",visibility);
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown",key);
      window.removeEventListener("keyup",key);
      window.removeEventListener("blur",blur);
      document.removeEventListener("visibilitychange",visibility);
    };
  }, []);

  function dragStart(e: PointerEvent<HTMLDivElement>) {
    if (interrupt || drag.current || (e.target as Element).closest("button")) return;
    const x = flight.current.x;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id:e.pointerId, origin:x, from:e.clientX, target:x };
  }
  function dragMove(e: PointerEvent<HTMLDivElement>) {
    const input = drag.current;
    if (!input || input.id !== e.pointerId) return;
    const span = Math.min(760,e.currentTarget.clientWidth);
    const aim = input.origin + (e.clientX-input.from)*26/span;
    input.target = Math.max(-8, Math.min(8,aim));
    // Let the player reverse immediately after reaching either edge.
    input.origin += input.target - aim;
  }
  function dragEnd(e: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id === e.pointerId) drag.current = null;
    if (held.current.has("p"+e.pointerId)) steer("p"+e.pointerId,0);
  }

  return (
    <div ref={root} className="flight-run" tabIndex={-1} role="region" aria-label="Overdrive"
      data-interrupt={interrupt} data-boost={boosted}
      onPointerDown={dragStart} onPointerMove={dragMove} onLostPointerCapture={dragEnd}
      onPointerUp={dragEnd} onPointerCancel={dragEnd} onContextMenu={e => { if (!interrupt) e.preventDefault(); }}>
      {!interrupt && (
        <>
          <div className="flight-hud">
            <div className="flight-score">
              <div><span>Score</span><b>{scoreText(hud.score)}</b></div>
              <div className="flight-rings" aria-label={hud.hits+" rings in "+timeText(hud.tick)}>
                <Circle size={16} strokeWidth={4}/>{hud.hits}<small>{timeText(hud.tick)}</small>
              </div>
            </div>
            <div className="flight-clock">
              <div className="flight-shields" data-low={hud.shields===1} aria-label={hud.shields+" shields remaining"}>
                {Array.from({ length:SHIELDS },(_,i) => (
                  <Shield key={i} aria-hidden="true" fill={i < hud.shields ? "currentColor" : "none"} opacity={i < hud.shields ? 1 : .35}/>
                ))}
              </div>
              <div className="flight-guide" aria-hidden="true">
                <i style={{ left:position(gateX(hud.gates)), width:11*RADIUS+"%" }}/>
                <b />
              </div>
              {!countdown && <span key={level} className="flight-stage">Stage {String(level).padStart(2,"0")}</span>}
            </div>
            <div className="flight-tools">
              <div className="flight-menu">
                <button className="flight-sound" type="button" onClick={audio.toggle} aria-pressed={audio.enabled}
                  aria-label={audio.enabled ? "Mute race sound" : "Enable race sound"} aria-keyshortcuts="M"
                  title={audio.enabled ? "Mute sound (M)" : "Enable sound (M)"}>
                  {audio.enabled ? <Volume2 size={20}/> : <VolumeX size={20}/>}
                </button>
                <button type="button" onClick={pause} aria-label="Pause trial" title="Pause (P)"><Pause size={19} fill="currentColor"/></button>
                <button type="button" onClick={exit} aria-label="Exit trial" title="Exit (Esc)"><X size={22}/></button>
              </div>
              <div className="flight-charge" aria-label={boosted ? "Double points" : hud.streak+" of "+OVERDRIVE+" rings to Overdrive"}>
                <div>{Array.from({ length:OVERDRIVE },(_,i) => <i key={i} data-lit={hud.streak > i}/>)}</div>
                {boosted ? "2× active" : "Overdrive"}
              </div>
            </div>
          </div>
          {[ -1, 1 ].map(side => (
            <button type="button" key={side} className={`flight-steer ${side < 0 ? "left" : "right"}`}
              aria-label={side < 0 ? "Steer left" : "Steer right"}
              data-held={pressed === side}
              onPointerDown={e => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                steer("p"+e.pointerId,side);
              }}
              onClick={e => {
                if (e.detail === 0 && !countdown) tap.current = { side, until:flight.current.tick + 7 };
              }}>
              {side < 0 ? <ChevronLeft size={34} strokeWidth={3}/> : <ChevronRight size={34} strokeWidth={3}/>}
              <kbd>{side < 0 ? "A" : "D"}</kbd>
            </button>
          ))}
          {countdown > 0 && (
            <div className="flight-ready">
              <p className="flight-tag">Overdrive · {pilotName}</p>
              <strong key={countdown}>{countdown}</strong>
              <p className="flight-caption">Fly through the gold rings</p>
              <p className="flight-rules">3 misses end your run · {OVERDRIVE} in a row = 2×</p>
              <p className="flight-help">
                <span><ArrowLeft size={15}/><ArrowRight size={15}/> or A / D to steer</span>
                <span>Drag or hold the arrows to steer</span>
              </p>
            </div>
          )}
          {!countdown && hud.tick < 24 && <div className="flight-go">Go!</div>}
          {hud.gates > 0 && (
            <div key={hud.gates} className="flight-points" data-hit={hud.lastPoints>0}>
              {hud.lastPoints ? <>{hud.perfect ? "Perfect" : "Ring"} +{hud.lastPoints}</> : "−1 shield"}
              {hud.streak > 1 && <small>{hud.streak === OVERDRIVE ? "Overdrive!" : hud.streak+" in a row"}</small>}
              {!hud.lastPoints && hud.shields===1 && <small>Last shield</small>}
            </div>
          )}
        </>
      )}

      {interrupt && (
        <div className="flight-interrupt">
          <section aria-label={done ? "Overdrive results" : "Game paused"}>
            <p className="flight-tag"><Flag size={15} fill="currentColor"/>{pilotName} · Overdrive · {timeText(hud.tick)}</p>
            <h2>{done ? hud.shields ? "Limit reached!" : "Game over" : "Paused"}</h2>
            <div className="flight-total" aria-live="polite">
              {scoreText(hud.score)} <small>{done && hud.score>hud.best ? "New best!" : "Points"}</small>
            </div>
            <dl>
              <div><dt>Rings</dt><dd>{hud.hits}</dd></div>
              <div><dt>Best streak</dt><dd>{hud.longest}</dd></div>
              <div><dt>High score</dt><dd>{scoreText(done ? Math.max(hud.best,hud.score) : hud.best)}</dd></div>
            </dl>
            {done ? <div className="flight-entry"><ScoreEntry run={ranked} /></div> :
              <p className="flight-tip">Steer with A / D, arrow keys or a drag. Hit a ring for 100 points or its center for 150. Chain {OVERDRIVE} hits for double points until you miss. Each miss costs one shield.</p>}
            <div className="flight-choices">
              <button type="button" autoFocus onClick={done ? retry : pause}>
                {done ? <><RotateCcw size={18}/>Retry</> : <><Play size={18} fill="currentColor"/>Resume</>}
              </button>
              {!done && <button type="button" onClick={retry}>Restart</button>}
              <button type="button" onClick={exit}>Exit</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
