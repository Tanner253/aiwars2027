"use client";

import { useEffect,useRef,useState, type CSSProperties } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Check, ChevronsRight, Crown, Flag, Play, RefreshCw, Share2, Trophy } from "lucide-react";
import { TEAMS } from "@/config/candidates";
import { digits, GAME_NAMES, METRICS, scoreboard, type Board,type Game,type Period,type Score } from "@/lib/scores";
import { preview } from "../game/scene";
import { useGame } from "../game/GameProvider";
import { useReducedMotion } from "@/lib/useReducedMotion";
import "./hall.css";

function Tower(){
  const ref=useRef<HTMLCanvasElement>(null);
  const still=useReducedMotion();
  useEffect(()=>{
    const c=ref.current?.getContext("2d");
    if(!c)return;
    let frame=0,last=-Infinity;
    function draw(t:number){
      if(t-last>50){
        last=t;
        preview(c!,480,300,t/1000,"#45ffd5");
      }
      if(!still)frame=requestAnimationFrame(draw);
    }
    draw(0);
    return ()=>cancelAnimationFrame(frame);
  },[still]);
  return <canvas className="board-tower" width={480} height={300} ref={ref} aria-hidden/>;
}

function useBoard(game:Game,period:Period){
  const [board,save]=useState<Board|null>(null);
  const [lost,fail]=useState(false);
  const [cycle,refresh]=useState(0);
  useEffect(()=>{
    const abort=new AbortController();
    let timer:number,generation=0;
    async function poll(){
      clearTimeout(timer);
      const current=++generation;
      if(document.hidden)return;
      try{
        const res=await fetch("/api/scores/?game="+game+"&period="+period,{
          cache:"no-store",signal:AbortSignal.any([abort.signal,AbortSignal.timeout(10000)])
        });
        if(!res.ok)throw new Error();
        const data:Board=await res.json();
        if(!abort.signal.aborted&&generation===current){save(data);fail(false)}
      }catch{if(!abort.signal.aborted&&generation===current)fail(true)}
      if(!abort.signal.aborted&&generation===current)timer=window.setTimeout(poll,5000);
    }
    poll();
    document.addEventListener("visibilitychange",poll);
    window.addEventListener("arcade-score",poll);
    return ()=>{
      abort.abort();clearTimeout(timer);
      window.removeEventListener("arcade-score",poll);
      document.removeEventListener("visibilitychange",poll);
    };
  },[game,period,cycle]);
  return {board,lost,reload:()=>refresh(c=>c+1)};
}

function ago(then:number,now:number){
  const seconds=Math.floor((now-then)/1000);
  if(seconds<60)return "Just now";
  if(seconds<3600)return Math.floor(seconds/60)+"m ago";
  if(seconds<86400)return Math.floor(seconds/3600)+"h ago";
  return new Date(then).toLocaleDateString("en-US",{month:"short",day:"numeric"});
}
function Listing({row,now}:{row:Score;now:number}){
  const team=TEAMS[row.pilot];
  return <tr className={row.mine?"is-self":""} data-rank={row.rank}>
    <td>{row.rank===1?<Crown aria-label="1st" size={23} fill="currentColor"/>:String(row.rank).padStart(2,"0")}</td>
    <th scope="row">
      <span className="driver-icon" style={{backgroundPosition:row.pilot*25+"% 50%"}} aria-hidden/>
      <span>{row.name}{row.mine&&<b>You</b>}<small>#{row.tag}</small></span>
    </th>
    <td style={{color:team.stripe}}>{team.name}</td>
    <td>{digits(row.detail)}</td>
    <td>{digits(row.score)}</td>
    <td><time dateTime={new Date(row.at).toISOString()}>{ago(row.at,now)}</time></td>
  </tr>;
}
function Launch({game}:{game:Game}){
  const {setView}=useGame();
  const content=<><Play fill="currentColor" size={16}/> Play {GAME_NAMES[game]}</>;
  return game==="race"?<Link className="score-play" href="/#overdrive">{content}</Link>:
    <button type="button" className="score-play" onClick={()=>setView("open")}>{content}</button>;
}

function Results({game,period}:{game:Game;period:Period}){
  const {board,lost,reload}=useBoard(game,period);
  const [remove,setRemove]=useState<"ask"|"wait"|"error"|null>(null);
  const [copied,copy]=useState(false);
  const self=board?.self;
  const top=board?.rows[0];
  async function clear(){
    setRemove("wait");
    try{
      const res=await fetch("/api/scores/",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"remove",game})});
      if(!res.ok)throw new Error();
      setRemove(null);reload();
    }catch{setRemove("error")}
  }
  async function share(){
    const url=location.href;
    try{
      if(navigator.share)await navigator.share({title:GAME_NAMES[game]+" leaderboard",url});
      else {await navigator.clipboard.writeText(url);copy(true);setTimeout(()=>copy(false),2200)}
    }catch(e){if((e as Error).name!=="AbortError")window.prompt("Copy leaderboard link",url)}
  }
  return <>
    <div className="ranking-tools">
      <div className="rank-filters">
        {(["all","today"] as const).map(mode=><Link key={mode} aria-current={mode===period?"page":undefined}
          href={scoreboard(game)+(mode==="today"?"&period=today":"")} scroll={false}>{mode==="all"?"All time":"Today"}</Link>)}
      </div>
      <span className="signal" aria-live="polite" data-live={!!board&&!lost}><i/>{lost?"Offline":board?"Live":"Connecting"}</span>
      <button type="button" className="share-rank" onClick={share} aria-label="Share leaderboard">
        {copied?<Check size={17}/>:<Share2 size={16}/>}<span>{copied?"Copied":"Share"}</span>
      </button>
    </div>
    {lost&&<div role="status" className="scores-error">{board?"Showing the last scores. Reconnecting…":"Rankings are temporarily unavailable."}
      <button type="button" onClick={reload}><RefreshCw size={13}/>Retry</button></div>}
    <div className="score-sheet">
      {top&&board ? <>
        <div className="pace">
          <div>
            <span className="eyebrow">{self?"Your rank":"Score to beat"}</span>
            <strong>{self?"#"+digits(self.rank):digits(top.score)}<small>{self?" / "+digits(board.total):" pts"}</small></strong>
          </div>
          <div>
            <span className="eyebrow">{self?"Your best":"Leader"}</span>
            <strong>{self?digits(self.score):top.name}</strong>
          </div>
          <div>
            <span className="eyebrow">{self?"Score to beat":"Players"}</span>
            <strong>{self?self.rank===1?"Leading":digits(top.score):digits(board.total)}</strong>
          </div>
          <Launch game={game}/>
        </div>
        <table className="high-scores">
          <caption className="sr-only">{GAME_NAMES[game]}, {period==="all"?"all time":"today"} top 50</caption>
          <thead><tr><th>#</th><th>Player</th><th>Lab</th><th>{METRICS[game]}</th><th>Points</th><th>Posted</th></tr></thead>
          <tbody>{board.rows.map(row=><Listing row={row} now={board.asOf} key={row.tag+"-"+row.at}/>)}</tbody>
          {self&&self.rank>50&&<tfoot><Listing row={self} now={board.asOf}/></tfoot>}
        </table>
      </>:board?<div className="open-podium">
        <div className="podium-medal"><Trophy strokeWidth={2.4} size={42}/></div>
        <h2 className="font-display">Take first place</h2>
        <p>{game==="race"?"Fly through the rings. Five in a row doubles your points.":"Stack the racks. A perfect drop scores double."}
          <br/>Post your score after a run to claim the top spot{period==="today"?" today":""}.</p>
        <Launch game={game}/>
      </div>:!lost&&<div className="open-podium" role="status">Loading the grid…</div>}
    </div>
    <div className="hall-note">
      <p>Top 50 · One best per browser per game. Ties go to the earlier score. Today resets at midnight UTC.</p>
      {self&&(remove===null?<button type="button" onClick={()=>setRemove("ask")}>Remove my {GAME_NAMES[game]} scores</button>:
        <div className="remove-rank">{remove==="error"?"Couldn’t remove. Try again?":"Remove both daily and all-time entries for this game?"}
          <button type="button" disabled={remove==="wait"} onClick={clear}>Remove</button>
          <button type="button" disabled={remove==="wait"} onClick={()=>setRemove(null)}>Cancel</button></div>)}
    </div>
  </>;
}
export default function Hall(){
  const params=useSearchParams();
  const game=params.get("game")==="scale"?"scale":"race";
  const period=params.get("period")==="today"?"today":"all";
  return <div className="hall">
    <div className="wrap">
      <div className="hall-title">
        <div><div className="eyebrow"><Flag size={15} fill="currentColor"/> Global arcade</div>
        <h1 className="font-display">Leader<span>boards</span></h1></div>
        <Link href="/">Arcade <ChevronsRight size={17}/></Link>
      </div>
      <nav className="pick-game" aria-label="Game leaderboards">
        {(["race","scale"] as const).map(g=><Link key={g} aria-current={g===game?"page":undefined}
            href={scoreboard(g)+(period==="today"?"&period=today":"")} scroll={false}
            style={{"--hot":g==="scale"?"#5bfff2":"#ffe431"} as CSSProperties}>
          {g==="scale"&&<Tower/>}
          <div><small>0{g==="race"?1:2} / {g==="race"?"Survival":"Stacking"}</small><strong>{GAME_NAMES[g]}</strong></div>
        </Link>)}
      </nav>
      <Results game={game} period={period} key={game+period}/>
    </div>
  </div>;
}
