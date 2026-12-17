"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Box, Pause, Play, Rotate3D, X } from "lucide-react";
import Link from "next/link";
import { TEAMS } from "@/config/candidates";
import { SITE } from "@/config/site";
import { useTeamRows } from "@/lib/market-context";
import { fmtOdds } from "@/lib/format";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { Emblem } from "../TeamBadge";
import { SymbolMark } from "../Brand";
import type { Design } from "./coinEngine";
import { startSparks } from "./sparks";
import "./arena.css";

const main: Design = { name: "AI Wars", ticker: SITE.ticker, color: "#ff5b16", code: "AW" };
const designs: Design[] = [main, ...TEAMS.map(t=>({name:t.name,ticker:t.ticker,code:t.abbr,color:t.stripe}))];
type State = ReturnType<typeof import("./coinEngine").createCoin>;


function Coin({ design, paused, inspect=false }: { design:Design; paused:boolean; inspect?:boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const reduced = useReducedMotion();
  const live = useRef({ design, paused, reduced });
  const wake = useRef<() => void>(()=>{});
  useEffect(() => {
    live.current = { design, paused, reduced };
    wake.current();
  }, [design,paused,reduced]);

  useEffect(() => {
    const el=canvas.current!;
    const surface = inspect ? el : el.closest<HTMLElement>(".race-hero")!;
    const shell=el.parentElement!;
    let engine:State | undefined;
    let canRender=false;
    let active=true, visible=false, current=live.current.design;
    let frame=0, last=0, elapsed=0, angle=0, tilt=0, spin=0, px=0, py=0, targetX=0, targetY=0;
    let dragging=false, lastX=0, lastY=0, startX=0, startY=0, lastMove=0, drift=0;
    let needsRender=true, played=false, idle=0;
    function draw(now:number){
      frame=0;
      if (!active || !canRender || !visible || document.hidden) return;
      const dt=Math.min(.05,(now-last)/1000);
      const { design, paused, reduced }=live.current;
      const frozen=paused || reduced;
      if(!frozen && !dragging && now-last<1000/(inspect ? 60 : 43)) { schedule(); return; }
      last=now;
      if(current!==design) {
        current=design; engine?.setDesign(design);
        angle=frozen ? 0 : -1.49; spin=0; tilt=0; needsRender=true; idle=0;
      }
      if (!frozen || needsRender || dragging || !played) {
        if(!frozen) {
          elapsed+=dt;
          const ease=1-Math.exp(-6.4*dt);
          px+=(targetX-px)*ease;
          py+=(targetY-py)*ease;
          if(!dragging){
            idle+=dt;
            angle+=spin*dt;
            spin*=Math.exp(-3.55*dt);
            if(Math.abs(spin)<.14 && idle>.1) {
              const snap=Math.round(angle/Math.PI)*Math.PI;
              angle+=(snap-angle)*ease;
            }
            tilt*=Math.exp(-dt*4);
          }
        }
        const yaw = frozen ? angle+.17 : angle + Math.sin(elapsed*1.26)*.41 + px*.52 + .13;
        const pitch = frozen ? tilt-.09 : tilt + Math.cos(elapsed*1.5)*.17 - .1 + py*.36;
        const entrance = frozen ? 0 : -1.03 * Math.exp(-elapsed*3.5);
        if (engine) {
          engine.render(yaw+entrance,pitch, frozen ? -.035 : -.04 + .09*Math.sin(elapsed*.85),elapsed*1.75);
          if (!played) setReady(true);
        } else {
          shell.style.setProperty("--yaw", (yaw+entrance)+"rad");
          shell.style.setProperty("--pitch", pitch+"rad");
        }
        played=true;
        needsRender=false;
      }
      if (!frozen) schedule();
    }
    function schedule() {
      if(!frame && active && visible && !document.hidden) frame=requestAnimationFrame(draw);
    }
    wake.current=schedule;
    const observer = new IntersectionObserver(([e])=>{visible=e.isIntersecting; schedule();});
    observer.observe(el);
    const resize = new ResizeObserver(()=>{engine?.resize();needsRender=true;schedule()});
    resize.observe(el);
    function down(e:PointerEvent){
      if(!inspect || !e.isPrimary) return;
      el.setPointerCapture(e.pointerId);
      dragging=true;spin=0;idle=0;drift=0;
      startX=lastX=e.clientX; startY=lastY=e.clientY; lastMove=e.timeStamp;
    }
    function move(e:PointerEvent) {
      const r=el.getBoundingClientRect();
      const zoom=inspect ? 1.8 : .72;
      targetX=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)*zoom/r.width));
      targetY=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)*zoom/r.height));
      if(!dragging) return;
      const dx=(e.clientX-lastX)*5/r.width;
      drift=Math.max(drift,Math.hypot(e.clientX-startX,e.clientY-startY));
      angle+=dx;
      spin=Math.max(-19,Math.min(19,dx*1000/Math.max(8,e.timeStamp-lastMove)));
      tilt=Math.max(-1.2,Math.min(1.2,tilt-(e.clientY-lastY)*4/r.width));
      lastX=e.clientX;lastY=e.clientY;lastMove=e.timeStamp;
      needsRender=true; schedule();
    }
    function release(e:PointerEvent) {
      if(!dragging) return;
      dragging=false;
      if(live.current.reduced || live.current.paused){
        angle=(Math.round(angle/Math.PI)+(drift<4 ? 1 : 0))*Math.PI; tilt=0;spin=0;needsRender=true;
      } else if(drift<4) spin=11.6;
      else if(e.timeStamp-lastMove>80) spin=0;
      schedule();
    }
    function key(e:KeyboardEvent){
      if(!inspect || !["ArrowLeft","ArrowRight","Enter"," "].includes(e.key)) return;
      e.preventDefault();
      const direction=e.key==="ArrowLeft"?-1:1;
      if(live.current.reduced) { angle+=Math.PI*direction; needsRender=true; }
      else spin=direction*11.6;
      schedule();
    }
    function leave(){targetX=0;targetY=0;}
    function reset(){
      engine?.dispose(); engine=undefined; canRender=true;
      setReady(false); needsRender=true; schedule();
    }
    surface.addEventListener("pointermove",move);
    surface.addEventListener("pointerleave",leave);
    el.addEventListener("pointerdown",down);
    el.addEventListener("pointerup",release);
    el.addEventListener("pointercancel",release);
    el.addEventListener("keydown",key);
    el.addEventListener("webglcontextlost",reset);
    document.addEventListener("visibilitychange",schedule);
    import("./coinEngine").then(async ({createCoin})=>{
      await document.fonts.ready;
      if(!active) return;
      if(el.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"low-power"})) {
        engine=createCoin(el,current);
      }
      canRender=true; schedule();
    }).catch(()=>{ if(active) reset(); });
    return ()=>{
      active=false;cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();engine?.dispose();
      surface.removeEventListener("pointermove",move);
      surface.removeEventListener("pointerleave",leave);
      el.removeEventListener("pointerdown",down);
      el.removeEventListener("pointerup",release);
      el.removeEventListener("pointercancel",release);
      el.removeEventListener("keydown",key);
      el.removeEventListener("webglcontextlost",reset);
      document.removeEventListener("visibilitychange",schedule);
    };
  },[inspect]);
  return (
    <span className={`medallion ${ready ? "ready" : ""} ${paused ? "frozen":""}`}>
      {!ready && <>
        <span aria-hidden="true" className="coin-fallback">
          {design.code==="AW" ? <SymbolMark size={64}/> : <svg viewBox="0 0 32 32"><Emblem code={design.code}/></svg>}
        </span>
        <span aria-hidden="true" className="coin-fallback reverse">27</span>
      </>}
      <canvas ref={canvas} tabIndex={inspect ? 0 : undefined} role={inspect ? "button" : undefined} aria-hidden={!inspect}
        aria-label={inspect ? "Drag to rotate the coin. Press Enter or an arrow key to flip it." : undefined} />
    </span>
  );
}

function Collection({ close }: { close:()=>void }) {
  const [index, setIndex]=useState(0);
  const dialog=useRef<HTMLDialogElement>(null);
  const labs=useTeamRows();
  const design=designs[index];
  const lab=labs[index-1];
  useEffect(()=>{
    const el=dialog.current!, before=document.activeElement;
    el.showModal();
    return ()=>{el.close(); if(before instanceof HTMLElement) before.focus({preventScroll:true});};
  },[]);
  function cycle(offset:number){ setIndex(i=>(i+offset+designs.length)%designs.length); }
  return (
    <dialog ref={dialog} className="collection" aria-label="Explore the six coins" onCancel={close}
      onClick={e=>{if(e.target===e.currentTarget) close();}} style={{"--metal":design.color} as CSSProperties}>
      <article>
        <header>
          <span className="eyebrow"><Box size={17}/> Coin gallery</span>
          <button type="button" aria-label="Close gallery" onClick={close}><X size={21}/></button>
        </header>
        <div className="coin-stage">
          <div className="orbit" aria-hidden="true"/>
          <button type="button" aria-label="Previous coin" onClick={()=>cycle(-1)}><ArrowLeft size={20}/></button>
          <Coin design={design} paused={false} inspect/>
          <button type="button" aria-label="Next coin" onClick={()=>cycle(1)}><ArrowRight size={20}/></button>
        </div>
        <div className="spin-tip"><Rotate3D size={16}/> Drag to rotate · Tap to flip</div>
        <div className="collection-text" aria-live="polite">
          <h2 className="font-display">{lab ? lab.name+" to Win" : SITE.name}</h2>
          <p>${lab?.ticker || design.ticker} <span>·</span> {lab ? (lab.odds === null ? "Lab coin" : fmtOdds(lab.odds)+" win odds") : "Main coin"}</p>
        </div>
        <footer>
          <span className="eyebrow">0{index+1} / 0{designs.length}</span>
          <Link onClick={close} className="text-link" href={lab ? "/labs/#"+lab.id : "/aiwars/"}>Coin details <ArrowRight size={16}/></Link>
        </footer>
      </article>
    </dialog>
  );
}

export default function Medallion() {
  const [open,setOpen]=useState(false);
  const [paused,pause]=useState(false);
  const reduced=useReducedMotion();
  const sparks=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const sync=()=>setOpen(location.hash==="#coins");
    sync();
    window.addEventListener("hashchange",sync);
    return ()=>window.removeEventListener("hashchange",sync);
  },[]);
  function closeGallery(){
    setOpen(false);
    if(location.hash==="#coins") history.replaceState(null,"",location.pathname+location.search);
  }
  useEffect(()=>{
    if(reduced || paused || open) return;
    return startSparks(sparks.current!);
  },[paused,reduced,open]);
  return (
    <>
      <canvas className="hot-air" ref={sparks} aria-hidden="true" />
      <div className="hero-objects">
        <button type="button" className="relic" onClick={()=>setOpen(true)} aria-label="Explore all six coins in 3D">
          <Coin design={main} paused={paused||open}/>
        </button>
      </div>
      <div className="arena-controls">
        <button type="button" aria-label="View coins" onClick={()=>setOpen(true)}><Box size={15}/> <span>View coins</span></button>
        {!reduced && <button type="button" aria-label={paused ? "Resume scene" : "Pause scene"} onClick={()=>pause(!paused)}>
          {paused ? <Play size={13} fill="currentColor"/> : <Pause size={13} fill="currentColor"/>}
        </button>}
      </div>
      {open && <Collection close={closeGallery} />}
    </>
  );
}
