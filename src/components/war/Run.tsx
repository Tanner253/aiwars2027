"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Circle, Flag, Pause, Play, RotateCcw, X } from "lucide-react";
import { TEAMS } from "@/config/candidates";
import "./run.css";

const course = [0, -3.6, -5.8, -.5, 4.1, 6, 1.5, -3.2, -5.4, 1.5, 5.8, 0, -5, -1, 5.5, 2.5, -4, -6, 1, 5.8, -.5, -5.5, 3, 0];
export function gateX(i: number) { return course[i] ?? 0; }

type Props = {
  pilot: number;
  onFrame: (elapsed: number, x: number, bank: number, flash: number) => void;
  play: (cue: "launch" | "fire" | "hit" | "finish" | "close") => void;
  onExit: () => void;
};
const recordKey = "aiwars:time-trial:best:v1";
const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(n, limit));
const scoreText = (n: number) => String(n).padStart(4, "0");

function start(best = 0) {
  return {
    time: -3, x: 0, speed: 0, flash: 0, gates: 0, hits: 0, streak: 0, longest: 0,
    score: 0, lastPoints: 0, perfect: false, best, paused: false,
  };
}

type Drag = { id:number; from:number; origin:number; target:number };

export default function Run({ pilot, onFrame, play, onExit }: Props) {
  // The renderer runs at display rate, while React only updates the score
  // and readouts on tenths of a second or changes of state.
  const root = useRef<HTMLDivElement>(null);
  const actions = useRef({ onFrame, play, onExit });
  const flight = useRef(start());
  const [hud, display] = useState(flight.current);
  const held = useRef(new Map<string,number>());
  const drag = useRef<Drag | null>(null);
  const [pressed, press] = useState(0);
  const previous = useRef<number | null>(null);
  const pilotName = TEAMS[pilot]?.name ?? "Pilot";
  const done = hud.gates === course.length;
  const countdown = hud.time < 0;
  const interrupt = done || hud.paused;
  const remain = Math.ceil((course.length-Math.max(0,hud.time))*10);
  const best = Math.max(hud.best,hud.score);

  useEffect(() => { actions.current = { onFrame, play, onExit }; }, [onFrame, play, onExit]);

  function steer(key: string, direction: number) {
    if (direction) held.current.set(key, direction);
    else held.current.delete(key);
    press([...held.current.values()].at(-1) ?? 0);
  }
  function release() {
    drag.current = null;
    held.current.clear();
    press(0);
    previous.current = null;
  }
  function pause() {
    const state = flight.current;
    if (state.gates === course.length) return;
    release();
    state.paused = !state.paused;
    display({ ...state });
    if (!state.paused) root.current?.focus({ preventScroll:true });
  }
  function retry() {
    release();
    const old = flight.current;
    const next = start(old.gates === course.length ? Math.max(old.score, old.best) : old.best);
    flight.current = next;
    actions.current.onFrame(0,0,0,0);
    display({ ...next });
    root.current?.focus({ preventScroll:true });
  }
  function exit() {
    release();
    actions.current.play("close");
    actions.current.onExit();
  }

  useEffect(() => {
    root.current?.focus({ preventScroll:true });
    const initial = flight.current;
    try { initial.best = Math.max(0, Number(localStorage.getItem(recordKey)) || 0); } catch {}
    display({ ...initial });
    actions.current.onFrame(0,0,0,0);

    function scoreRing(state: ReturnType<typeof start>) {
      const distance = Math.abs(state.x - gateX(state.gates));
      state.gates++;
      state.perfect = distance <= .75;
      state.lastPoints = 0;
      if (distance <= 2.3) {
        state.lastPoints = 100 + state.streak*10 + (state.perfect ? 50 : 0);
        state.score += state.lastPoints;
        state.hits++;
        state.streak++;
        state.longest = Math.max(state.longest, state.streak);
        state.flash = 1;
        actions.current.play("hit");
      } else {
        state.streak = 0;
      }
      if (state.gates === course.length) {
        if (state.score > state.best) {
          try { localStorage.setItem(recordKey, String(state.score)); } catch {}
        }
        actions.current.play("finish");
        release();
      }
    }

    let frame = 0;
    function animate(now: number) {
      frame = requestAnimationFrame(animate);
      const f = flight.current;
      if (f.paused || f.gates === course.length) return;
      let dt = previous.current === null ? 0 : Math.min(.25,(now-previous.current)/1000);
      previous.current = now;
      const before = Math.floor(f.time*10);
      if (f.time < 0) {
        const tick = Math.ceil(-f.time);
        f.time += dt;
        if (f.time >= 0) {
          dt = f.time;
          f.time = 0;
          actions.current.play("launch");
        } else {
          dt = 0;
          if (Math.ceil(-f.time) < tick) actions.current.play("fire");
        }
      }

      // Integrate right up to each crossing, including on slow devices.
      while (dt > 0 && f.gates < course.length) {
        const crossing = f.gates + 1;
        const step = Math.min(dt,1/90,crossing-f.time);
        const direction = [...held.current.values()].at(-1) ?? 0;
        const target = drag.current && !direction
          ? clamp((drag.current.target-f.x)*12, 16)
          : direction*14;
        f.speed += (target-f.speed) * (1-Math.exp(-step*(target ? 16 : 24)));
        f.x = clamp(f.x + f.speed*step, 8);
        f.flash = Math.max(0, f.flash-step*2.8);
        f.time += step;
        dt -= step;
        if (f.time >= crossing) scoreRing(f);
      }
      actions.current.onFrame(Math.max(0,f.time), f.x, clamp(f.speed/14,1), f.flash);
      root.current?.style.setProperty("--pilot-x", (50+f.x*5.5)+"%");
      if (Math.floor(f.time*10) !== before) display({ ...f });
    }
    function blur() {
      if (!flight.current.paused && flight.current.gates < course.length) pause();
    }
    function visibility() { if (document.hidden) blur(); }
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const direction = e.code==="ArrowLeft" || e.code==="KeyA" ? -1 : e.code==="ArrowRight" || e.code==="KeyD" ? 1 : 0;
      if (direction) {
        e.preventDefault();
        if (!e.repeat) steer(e.code, e.type === "keyup" ? 0 : direction);
        return;
      }
      if (e.type !== "keydown" || e.repeat) return;
      if (e.code === "Escape") { e.preventDefault(); exit(); return; }
      if ((e.code === "Space" || e.code === "Enter") && e.target instanceof HTMLButtonElement) return;
      if (e.code === "KeyP" || e.code === "Space") { e.preventDefault(); pause(); }
      if (e.code === "Enter" && flight.current.gates === course.length) { e.preventDefault(); retry(); }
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
    input.target = clamp(input.origin + (e.clientX-input.from)*26/span,8);
  }
  function dragEnd(e: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id === e.pointerId) drag.current = null;
    steer("p"+e.pointerId,0);
  }

  return (
    <div ref={root} className="flight-run" tabIndex={-1} role="region" aria-label="Ring time trial"
      onPointerDown={dragStart} onPointerMove={dragMove} onLostPointerCapture={dragEnd}
      onPointerUp={dragEnd} onPointerCancel={dragEnd} onContextMenu={e => e.preventDefault()}>
      {!interrupt && (
        <>
          <div className="flight-hud">
            <div className="flight-score">
              <div><span>Score</span><b>{scoreText(hud.score)}</b></div>
              <div className="flight-rings"><Circle size={16} strokeWidth={4}/>{hud.hits}<small> / {course.length}</small></div>
            </div>
            <div className="flight-clock">
              <span className={remain <= 50 ? "low" : ""} aria-label={remain/10+" seconds remaining"}>
                {String(Math.floor(remain/10)).padStart(2,"0")}<small>.{remain%10}</small>
              </span>
              <div className="flight-guide" aria-hidden="true">
                <i style={{ left:(50+gateX(hud.gates)*5.5)+"%" }}/>
                <b />
              </div>
            </div>
            <div className="flight-menu">
              <button type="button" onClick={pause} aria-label="Pause trial" title="Pause (P)"><Pause size={19} fill="currentColor"/></button>
              <button type="button" onClick={exit} aria-label="Exit trial" title="Exit (Esc)"><X size={22}/></button>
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
                if (e.detail === 0 && !countdown) flight.current.speed = side*55;
              }}>
              {side < 0 ? <ChevronLeft size={34} strokeWidth={3}/> : <ChevronRight size={34} strokeWidth={3}/>}
              <kbd>{side < 0 ? "A" : "D"}</kbd>
            </button>
          ))}
          {countdown && (
            <div className="flight-ready">
              <p className="flight-tag">Time trial · {pilotName}</p>
              <strong key={Math.ceil(-hud.time)}>{Math.ceil(-hud.time)}</strong>
              <p className="flight-caption">Fly through all 24 gold rings</p>
              <p className="flight-help">
                <span><ArrowLeft size={15}/><ArrowRight size={15}/> or A / D to steer</span>
                <span>Drag or hold the arrows to steer</span>
              </p>
            </div>
          )}
          {!countdown && hud.time < .8 && <div className="flight-go">Go!</div>}
          {hud.gates > 0 && hud.time-hud.gates < .8 && (
            <div key={hud.gates} className="flight-points" data-hit={hud.lastPoints>0}>
              {hud.lastPoints ? <>{hud.perfect ? "Perfect" : "Ring"} +{hud.lastPoints}</> : "Miss"}
              {hud.streak > 1 && <small>{hud.streak} in a row</small>}
            </div>
          )}
        </>
      )}

      {interrupt && (
        <div className="flight-interrupt">
          <section aria-label={done ? "Time trial results" : "Game paused"}>
            <p className="flight-tag"><Flag size={15} fill="currentColor"/>{pilotName} · Time trial</p>
            <h2>{done ? hud.hits===course.length ? "Perfect run!" : "Finish!" : "Paused"}</h2>
            <div className="flight-total" aria-live="polite">
              {scoreText(hud.score)} <small>{done && hud.score>hud.best ? "New best!" : "Points"}</small>
            </div>
            <dl>
              <div><dt>Rings</dt><dd>{hud.hits} / {course.length}</dd></div>
              <div><dt>Best streak</dt><dd>{hud.longest}</dd></div>
              <div><dt>High score</dt><dd>{scoreText(done ? best : hud.best)}</dd></div>
            </dl>
            {!done && <p className="flight-tip">Steer with A / D, arrow keys or a drag. Each ring earns 100 points. Center hits and streaks earn bonuses.</p>}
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
