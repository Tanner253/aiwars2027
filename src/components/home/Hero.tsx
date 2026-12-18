"use client";

import Link from "next/link";
import { useState, useEffect, useRef, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown, CircleHelp, Crosshair, Flag, Flame, Layers3, Pause, Play, Trophy, Volume2, VolumeX } from "lucide-react";
import { EVENTS } from "@/config/race";
import { SITE } from "@/config/site";
import { useMarket, useTeamRows } from "@/lib/market-context";
import { fmtOdds, fmtDate } from "@/lib/format";
import { oddsCheckDate } from "@/lib/market";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { Stripes } from "../Brand";
import Modal from "../Modal";
import Collection from "../arena/Medallion";
import { useGame } from "../game/GameProvider";
import Title from "../war/Title";
import HeroCA from "./HeroCA";
import Circuit from "../war/Circuit";
import { createAudio } from "../war/audio";
import "../war/war.css";

const guide = [
  {Icon:Flag,title:"Top the arcade leaderboards",body:"In Overdrive, fly through five rings in a row for double points. Your third miss ends the race. In Scale Up, land perfect drops to grow your tower. Post your score with an arcade name after either game."},
  {Icon:Trophy,title:"Pick the top two",body:"The real competition is decided by the Text Arena leaderboard. Polymarket prices track the next of "+EVENTS.length+" checkpoints. Pick your finalists for December 31, 2027. Arcade scores have no effect on the real results."},
  {Icon:Flame,title:"Follow the six coins",body:"Each lab has a Solana memecoin. Once they launch, a share of creator fees from the five lab coins and the main coin will fund $"+SITE.ticker+" burns."},
];
const colors=["#2af6c2","#ff6635","#ffda28","#55a2ff","#ff4caa"];

export default function Hero() {
  const [guideOpen,setGuideOpen]=useState(false);
  const [gallery,showGallery]=useState(false);
  const [pilot,choose]=useState(0);
  const [racing,drive]=useState(false);
  const [audio,sound]=useState(false);
  const [paused,setPause]=useState<boolean|null>(null);
  const [swaps,swap]=useState(0);
  const reduced=useReducedMotion();
  const still=paused??reduced;
  const game=useGame();
  const teams=useTeamRows();
  const {oddsUrl,oddsEvent,oddsFailed}=useMarket();
  const rack=useRef<ReturnType<typeof createAudio>|null>(null);
  const controls=useRef<HTMLDivElement>(null);
  function startRace(){
    if(game.view==="open")game.setView("mini");
    rack.current?.play("select");
    drive(true);
  }
  useEffect(()=>{
    const sync=()=>{
      showGallery(location.hash==="#coins");
      if(location.hash==="#overdrive"){
        history.replaceState(history.state,"",location.pathname+location.search);
        drive(true);
      }
    };
    sync();
    rack.current=createAudio();
    window.addEventListener("hashchange",sync);
    return ()=>{rack.current?.dispose();window.removeEventListener("hashchange",sync)};
  },[]);
  useEffect(()=>{
    if(racing && game.view==="open")game.setView("mini");
  },[racing,game.view,game.setView]);
  useEffect(()=>{
    if(audio)rack.current?.pause(!racing && paused===true);
  },[audio,racing,paused]);
  function closeGallery(){
    showGallery(false);
    if(location.hash==="#coins")history.replaceState(null,"",location.pathname+location.search);
  }
  function select(i:number){
    if(i===pilot)return;
    rack.current?.play("select");
    choose(i);swap(s=>s+1);
  }
  function toggle(){
    if(audio)rack.current?.disable();
    else if(rack.current?.enable())rack.current.play("select");
    else return;
    sound(!audio);
  }
  function exitRace(){
    rack.current?.disable();
    sound(false);
    drive(false);
  }
  const play=(event:Parameters<ReturnType<typeof createAudio>["play"]>[0])=>rack.current?.play(event);
  return (
    <section className="arcade" data-still={still} style={{"--team":colors[pilot]} as CSSProperties}>
      <Circuit pilot={pilot} racing={racing} reduce={reduced} audio={{enabled:audio,rack,toggle}} exit={exitRace} scaleUp={game.toggle}
        stopped={still||gallery||guideOpen||game.view==="open"} />
      {swaps>0&&!still&&<div key={swaps} aria-hidden="true" className="pilot-wipe">
        <i style={{backgroundPosition:pilot*25+"% 50%"}}/>
        <b>{teams[pilot].name}</b>
      </div>}
      <div className="cabinet">
        <div className="start-menu">
          <h1><Title className="arcade-title"/></h1>
          <div className="play-options">
            <button type="button" className="race-now" onClick={startRace}>
              <Play size={21} fill="currentColor" strokeWidth={3}/> Start race
            </button>
            <button type="button" className="game-now" aria-label="Play Scale Up" onClick={()=>{if(audio)toggle();game.toggle()}}>
              <Layers3 size={23} strokeWidth={2.5}/>Scale Up
            </button>
          </div>
          <div className="side-options">
            <Link className="boards-link" href="/leaderboards/"><Trophy size={17}/>Leaderboards</Link>
            <i/>
            <Link href="/race/?view=pickem"><Crosshair size={17}/>Pick’em</Link>
            <i/>
            <button className="guide" type="button" onClick={()=>setGuideOpen(true)}><CircleHelp size={17}/>How it works</button>
          </div>
          <HeroCA/>
        </div>
        <div className="grid-deck">
          <div className="deck-heading">
            <h2><i/>Choose your pilot</h2>
            <a className="arc-source" href={oddsUrl} target="_blank" rel="noopener noreferrer">
              {oddsEvent&&!oddsFailed&&<i/>}<span>{oddsFailed?"Last known":oddsEvent?fmtDate(oddsCheckDate(oddsEvent),false):""} </span>win odds<span> · Polymarket</span> <ArrowUpRight size={14}/>
            </a>
            <div className="scene-tools">
              <button type="button" onClick={toggle} title={audio?"Mute":"Enable sound"} aria-label={audio?"Mute sound":"Enable sound"} aria-pressed={audio}>{audio?<Volume2/>:<VolumeX/>}</button>
              <button type="button" onClick={()=>setPause(!still)} aria-label={still?"Resume scene":"Pause scene"}>{still?<Play fill="currentColor"/>:<Pause fill="currentColor"/>}</button>
            </div>
          </div>
          <div className="racers" role="group" aria-label="Choose a pilot" ref={controls}>
            {teams.map((team,i)=>(
              <button key={team.id} type="button" aria-pressed={i===pilot}
                aria-label={"Race for "+team.name} style={{"--paint":colors[i],"--pos":i*25+"%"} as CSSProperties}
                onPointerEnter={()=>play("hover")} onClick={()=>select(i)}
                onKeyDown={e=>{
                  if(!["ArrowLeft","ArrowRight"].includes(e.key))return;
                  e.preventDefault();
                  const j=(i+(e.key==="ArrowLeft"?-1:1)+teams.length)%teams.length;
                  select(j);controls.current?.querySelectorAll("button")[j]?.focus();
                }}>
                <span className="roster-cell">
                  <span className="driver" aria-hidden="true"><i/></span>
                  <span className="spec"><strong>{team.name}</strong>
                    <span>{fmtOdds(team.odds)}</span>
                  </span>
                </span>
                {pilot===i&&<span aria-hidden="true" className="player-one">1P</span>}
              </button>
            ))}
          </div>
          <a className="to-board" href="#burns">Burns &amp; standings <ChevronDown size={16}/></a>
        </div>
      </div>
      {gallery&&<Collection close={closeGallery}/>}
      {guideOpen && (
        <Modal label="How AI Wars works" onClose={() => setGuideOpen(false)}>
          <div className="eyebrow section-tag"><Stripes />AI Wars 2027</div>
          <h2 className="font-display mt-4 text-4xl">How it works</h2>
          <ol className="my-6 grid gap-5">
            {guide.map(({ Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <Icon className="mt-0.5 shrink-0 text-royal" size={21} />
                <div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm leading-relaxed text-fog">{body}</p></div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-4">
            <Link className="btn primary" href="/race/" onClick={() => setGuideOpen(false)}>Explore the race <ArrowRight size={16} /></Link>
            <Link className="text-link" href="/aiwars/#how-it-works" onClick={() => setGuideOpen(false)}>How burns work <ArrowRight size={15}/></Link>
          </div>
        </Modal>
      )}
    </section>
  );
}
