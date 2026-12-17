"use client";
import { useEffect, useRef, useState } from "react";
import Run, { gateX } from "./Run";
import type { RaceSound } from "./audio";

type Engine = Awaited<ReturnType<typeof import("./engine").makeEngine>>;
type FlightFrame = [progress:number,x:number,bank:number,flash:number,boost:number,damage:number];
type Props = {
  pilot: number;
  racing: boolean;
  stopped: boolean;
  reduce: boolean;
  exit: () => void;
  audio: RaceSound;
  scaleUp: () => void;
};

export default function Circuit({pilot,racing,stopped,reduce,exit,audio,scaleUp}:Props){
  const film=useRef<HTMLVideoElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const modal=useRef<HTMLDialogElement>(null);
  const screen=useRef<HTMLDivElement>(null);
  const panel=useRef<HTMLCanvasElement|null>(null);
  const boostLight=useRef<HTMLDivElement>(null);
  const impactLight=useRef<HTMLDivElement>(null);
  const renderFlight=useRef<((...args:FlightFrame)=>void)|null>(null);
  const [engine,connect]=useState<Engine>();
  const [visible,show]=useState(false);
  const [fallback,usePoster]=useState(false);
  const [videoError,missed]=useState(false);
  const [ready,prepared]=useState(false);
  const t=useRef(0);
  const latest=useRef<FlightFrame>([0,0,0,0,0,0]);
  const require3D=racing||pilot!==0||videoError;
  const started=useRef(false);
  const active=useRef(true);
  const loaded=useRef<Engine|undefined>(undefined);

  useEffect(()=>{
    active.current=true;
    const view=new IntersectionObserver(([e])=>show(e.isIntersecting));
    view.observe(stage.current!);
    return ()=>{view.disconnect();active.current=false;loaded.current?.dispose();};
  },[]);
  useEffect(()=>{
    if(!require3D||started.current) return;
    started.current=true;
    const canvas=document.createElement("canvas");
    canvas.setAttribute("aria-hidden","true");
    panel.current=canvas;
    if(!canvas.getContext("webgl2",{antialias:true,alpha:false,powerPreference:"high-performance"})){
      usePoster(true);return;
    }
    canvas.addEventListener("webglcontextlost",()=>{if(active.current)usePoster(true)});
    import("./engine").then(({makeEngine})=>makeEngine(canvas)).then(world=>{
      if(!active.current){world.dispose();return}
      loaded.current=world;
      connect(world);
    }).catch(()=>{if(active.current)usePoster(true)});
  },[require3D]);

  useEffect(()=>{
    const video=film.current!;
    let current=true;
    function sync(){
      if(!visible||stopped||document.hidden||require3D){
        if(!video.paused) t.current=video.currentTime;
        video.pause();
      } else {
        video.muted=true;
        video.play().catch(e=>{if(current&&e.name!=="AbortError")missed(true)});
      }
    }
    sync();
    document.addEventListener("visibilitychange",sync);
    return ()=>{current=false;document.removeEventListener("visibilitychange",sync)};
  },[require3D,stopped,visible]);

  useEffect(()=>{
    const dialog=modal.current!;
    if(!racing)return;
    dialog.showModal();
    return ()=>{dialog.close();prepared(false)};
  },[racing]);

  useEffect(()=>{
    if(!engine||!panel.current||fallback||!require3D)return;
    const host=racing?screen.current!:stage.current!;
    const canvas=panel.current;
    host.appendChild(canvas);
    let frame=0,prev=0,scale=1,slowTime=0,measured=0,last=0;
    const draw=()=>{
      if(racing){
        const [progress,x,bank,pulse,boost,damage]=latest.current;
        engine.race(progress,pilot,x,bank,pulse,boost,damage,gateX,reduce);
        if(boostLight.current)boostLight.current.style.opacity=String(reduce?0:boost*.68+pulse*.14);
        if(impactLight.current)impactLight.current.style.opacity=String(damage*(reduce ? .35 : 1));
      }else engine.intro(t.current,pilot);
    };
    function resize(){
      const w=host.clientWidth,h=host.clientHeight;
      if(!w||!h)return;
      const aspect=racing?w/h:16/9;
      const width=racing ? Math.round(Math.min(1600,Math.sqrt(1440000*aspect),w*Math.min(1.55,devicePixelRatio))*scale) : Math.min(1440,Math.ceil(Math.max(w,h*aspect)));
      engine!.size(width,Math.round(width/aspect));draw();
      if(racing)prepared(true);
    }
    // Downsample only the 3D canvas on slow devices. Keep the score display
    // sharp and don't penalize a single long frame during startup or resume.
    renderFlight.current=(...values)=>{
      if(values.every((value,i)=>value===latest.current[i]))return;
      latest.current=values;
      const now=performance.now(),elapsed=now-last;
      last=now;
      if(elapsed>0){slowTime+=Math.min(elapsed,110);measured++}
      if(measured>=36){
        const slow=slowTime/measured>26;
        slowTime=0;measured=0;
        if(slow&&scale>.66){scale*=.79;resize();return}
      }
      draw();
    };
    resize();
    const observer=new ResizeObserver(resize);observer.observe(host);
    function animate(now:number){
      if(document.hidden)return;
      frame=requestAnimationFrame(animate);
      if(now-prev<1000/45)return;
      t.current=(t.current+Math.min(.06,(now-prev)/1000))%12;
      prev=now;draw();
    }
    function start(){
      cancelAnimationFrame(frame);
      if(!document.hidden&&!racing&&visible&&!stopped)frame=requestAnimationFrame(animate);
    }
    start();
    document.addEventListener("visibilitychange",start);
    return ()=>{
      renderFlight.current=null;
      document.removeEventListener("visibilitychange",start);
      observer.disconnect();cancelAnimationFrame(frame);canvas.remove();
    };
  },[engine,pilot,stopped,racing,visible,fallback,require3D,reduce]);

  useEffect(()=>{
    if(!racing)latest.current=[0,0,0,0,0,0];
  },[racing]);

  useEffect(()=>{
    if(racing && fallback && audio.enabled)audio.toggle();
  },[racing,fallback,audio]);

  return <>
    <div className="opening" aria-hidden="true">
      <video ref={film} poster="/grid.webp" preload={reduce?"none":"auto"} loop muted playsInline
        autoPlay={visible&&!stopped&&!require3D} onError={()=>missed(true)}>
        <source src="/intro-mobile.mp4" media="(max-width: 740px) and (orientation: portrait)" type="video/mp4" />
        <source src="/intro.mp4" type="video/mp4" onError={()=>missed(true)}/>
      </video>
      <div className="circuit-stage" ref={stage} style={require3D&&!racing?{backgroundImage:"url(/ship"+pilot+".webp)"}:undefined}/>
    </div>
    <dialog className="time-trial" aria-label="AI Wars Overdrive" ref={modal}
      onCancel={e=>{e.preventDefault();exit();}}>
      <div ref={screen} className="circuit-screen" />
      <div ref={boostLight} aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none",opacity:0,background:"radial-gradient(ellipse at 50% 56%,transparent 50%,#00ecff2b 70%,#1be8ffbf 100%)"}}/>
      <div ref={impactLight} aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none",opacity:0,background:"radial-gradient(ellipse at 50% 56%,transparent 28%,#ff003f3d 56%,#ff125c 97%)"}}/>
      {racing && (fallback ? <section className="no-flight">
        <h2 className="font-display">Overdrive unavailable</h2>
        <p>Your browser couldn’t start WebGL 2. You can still play Scale Up here.</p>
        <button className="btn primary" onClick={()=>{exit();scaleUp();}}>Play Scale Up</button>
        <button className="btn" onClick={exit}>Back to pilots</button>
      </section> : ready && engine ?
        <Run pilot={pilot} audio={audio} onExit={exit} onFrame={(...values)=>renderFlight.current?.(...values)}/> :
        <div className="no-flight"><p role="status">Loading track…</p><button className="btn" onClick={exit}>Cancel</button></div>)}
    </dialog>
  </>;
}
