"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Trophy } from "lucide-react";
import { useGame } from "../game/GameProvider";
import { digits, nameHint, nameRule, scoreboard, type Game, type Score } from "@/lib/scores";
import "./entry.css";

const handleKey="aw:callsign";
type Ticket = { ticket?:string; error?:string };
type Result = { self?:Score; error?:string };
type Attempt = {
  start:Promise<Ticket>;
  inputs?:number[];
  posting?:boolean;
};
async function post<T>(data:object):Promise<T & {error?:string}> {
  try {
    const response=await fetch("/api/scores/",{
      method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify(data), signal:AbortSignal.timeout(12000)
    });
    const json=await response.json();
    if(response.ok)return json;
    return {error:json.error||"Scores temporarily unavailable."} as T & {error:string};
  } catch {
    return {error:"Couldn’t reach the leaderboard."} as T & {error:string};
  }
}

// Serialize starts so a quick retry cannot replace the anonymous browser
// cookie while a previous first-time request is still in flight.
let previousStart:Promise<unknown>=Promise.resolve();
function requestStart(game:Game,pilot:number){
  const queued=previousStart.then(()=>post<Ticket>({action:"start",game,pilot}));
  previousStart=queued;
  return queued;
}

// Only the player can opt a finished game into the public rankings. A new
// attempt invalidates earlier callbacks even when the network is slow.
export function useRankedRun(game:Game,pilot:number) {
  const active=useRef<Attempt|null>(null);
  const [points,setPoints]=useState(0);
  const [status,mark]=useState<"idle"|"sending"|"saved"|"offline">("idle");
  const [saved,remember]=useState<Score>();
  const [error,alert]=useState("");
  const [name,rename]=useState("");
  useEffect(()=>{try{rename(localStorage.getItem(handleKey)||"")}catch{}},[]);
  const start=useCallback(()=>{
    const attempt:Attempt={start:requestStart(game,pilot)};
    active.current=attempt;
    setPoints(0);mark("idle");remember(undefined);alert("");
    attempt.start.then(result=>{
      if(attempt===active.current&&!result.ticket){
        mark("offline");alert("Local run · leaderboard unavailable at start.");
      }
    });
  },[game,pilot]);
  const finish=useCallback((inputs:number[],score:number)=>{
    if(!active.current)return;
    active.current.inputs=inputs.slice();
    setPoints(score);
  },[]);
  async function submit(e:FormEvent) {
    e.preventDefault();
    const a=active.current;
    if(!a?.inputs||a.posting||!points||saved)return;
    const handle=name.trim().toUpperCase();
    if(!nameRule.test(handle)){alert(nameHint);return;}
    a.posting=true;
    mark("sending");alert("");
    const {ticket}=await a.start;
    if(!ticket||active.current!==a){if(active.current===a)mark("offline");return;}
    const r=await post<Result>({action:"submit",game,ticket,name:handle,inputs:a.inputs});
    if(active.current!==a)return;
    a.posting=false;
    if(!r.self){
      mark("idle");alert(r.error||"Couldn’t post. Try again.");return;
    }
    try{localStorage.setItem(handleKey,handle)}catch{}
    remember(r.self);mark("saved");
    window.dispatchEvent(new Event("arcade-score"));
  }
  return {game,points,status,name,error,saved,start,finish,submit,rename};
}

export function ScoreEntry({run}:{run:ReturnType<typeof useRankedRun>}) {
  const {setView}=useGame();
  const {game,points,name,error,saved,status}=run;
  const locked=status==="sending";
  const pending=points>0&&!saved&&status!=="offline";
  return (
    <div className="score-entry" onKeyDown={e=>{if(e.key!=="Escape")e.stopPropagation()}}
      onPointerDown={e=>e.stopPropagation()}>
      <div className="entry-heading">
        <span><Trophy size={14}/>{saved?"Global best":"Global rank"}</span>
        <Link href={scoreboard(game)} target={pending?"_blank":undefined} rel={pending?"noopener":undefined}
          aria-label={pending?"Leaderboard (opens in a new tab)":"Leaderboard"}
          onClick={()=>{if(!pending&&game==="scale")setView("closed")}}>
          Leaderboard <ArrowUpRight size={13}/>
        </Link>
      </div>
      {saved ? <div className="entry-saved" role="status">
        <strong>#{digits(saved.rank)}</strong><span>{saved.name}</span>
        <b>{digits(saved.score)} pts</b>
      </div> : !points ? <p>Score a point to join the board.</p> :
        status==="offline" ? <p role="status">{error||"Local run · scores unavailable."}</p> :
        <form onSubmit={run.submit}>
          <input aria-label="Public arcade name" type="text" placeholder="Arcade name" maxLength={12} autoComplete="off"
            spellCheck={false} autoCapitalize="characters" value={name} disabled={locked}
            onChange={e=>run.rename(e.target.value)} />
          <button type="submit" disabled={locked}>{locked?"Posting…":"Post score"}</button>
          <p role="status" className={error?"entry-error":""}>{error||"Public name · only your highest score counts."}</p>
        </form>}
    </div>
  );
}
