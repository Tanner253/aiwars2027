import { createHash, randomBytes } from "node:crypto";
import { MongoClient, type Collection, type Filter } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { isGame, nameHint, nameRule, type Game, type Period, type Score } from "@/lib/scores";
import { TEAMS } from "@/config/candidates";
import { replayRace } from "@/components/war/challenge";
import { replayScale } from "@/components/game/stack";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const TWO_HOURS=7200_000;
const DAY=86_400_000;
const COOKIE="aw_arcade";
const secret=()=>randomBytes(24).toString("hex");
const digest=(text:string)=>createHash("sha256").update(text).digest("hex");
const validId=(s:unknown):s is string=>typeof s==="string"&&/^[a-f0-9]{48}$/.test(s);
type Mark={name:string;pilot:number;score:number;detail:number;at:number};
type Best={_id:string;game:Game;today:Mark;all:Mark};
type Run={_id:string;game:Game;player:string;pilot:number;started:number;expires:Date;claim?:string;posted?:number};
type Bucket={_id:string;count:number;expires:Date};

// Separate collections and pool. No access to coin stats or crank records.
async function open(){
  const uri=process.env.ARCADE_MONGODB_URI || process.env.MONGODB_URI;
  if(!uri)throw new Error("No arcade storage");
  const client=new MongoClient(uri,{maxPoolSize:5,serverSelectionTimeoutMS:4800,connectTimeoutMS:4500});
  try{
    await client.connect();
    const db=client.db("aiwars2027");
    const best=db.collection<Best>("arcade_bests");
    const runs=db.collection<Run>("arcade_runs");
    const limits=db.collection<Bucket>("arcade_limits");
    await Promise.all([
      runs.createIndex({expires:1},{expireAfterSeconds:0}),
      limits.createIndex({expires:1},{expireAfterSeconds:0}),
      runs.createIndex({player:1,game:1}),
      best.createIndex({game:1,"all.score":-1,"all.at":1,_id:1}),
      best.createIndex({game:1,"today.score":-1,"today.at":1,_id:1}),
    ]);
    return {best,runs,limits};
  }catch(e){await client.close().catch(()=>{});throw e;}
}
let connection:ReturnType<typeof open>|undefined;
function store(){
  return connection??=open().catch(e=>{connection=undefined;throw e});
}
function json(data:object,status=200){
  return NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store","Vary":"Cookie"}});
}
function unavailable(e:unknown){
  // Only the numeric driver code may go into logs. Connection strings, cookies
  // and game recordings must never be printed.
  const code=(e as {code?:number})?.code;
  console.warn("Arcade store unavailable", Number.isInteger(code)?code:"connection");
  return json({error:"Leaderboard offline. Please try again soon."},503);
}
function identity(req:NextRequest){
  const value=req.cookies.get(COOKIE)?.value;
  return validId(value)?value:null;
}
function row(b:Best,period:Period,id:string,rank:number):Score{
  return {...b[period],rank,tag:b._id.slice(-5).toUpperCase(),mine:b._id===id};
}

async function position(best:Collection<Best>,filter:Filter<Best>,period:Period,id:string){
  if(!id)return null;
  const own=await best.findOne({...filter,_id:id});
  if(!own)return null;
  const s=own[period];
  const points=period+".score", time=period+".at";
  const ahead=await best.countDocuments({...filter,$or:[
    {[points]:{$gt:s.score}},
    {[points]:s.score,[time]:{$lt:s.at}},
    {[points]:s.score,[time]:s.at,_id:{$lt:id}},
  ]});
  return row(own,period,id,ahead+1);
}

export async function GET(req:NextRequest){
  const game=req.nextUrl.searchParams.get("game");
  const period=req.nextUrl.searchParams.get("period")??"all";
  if(!isGame(game)||(period!=="all"&&period!=="today"))return json({error:"Choose a game and period."},400);
  const now=Date.now(), key=identity(req);
  const id=key?digest(game+key):"";
  try{
    const {best}=await store();
    const filter:Filter<Best>=period==="all"?{game}:{game,"today.at":{$gte:now-now%DAY}};
    const [leaders,total]=await Promise.all([
      best.find(filter).sort({[period+".score"]:-1,[period+".at"]:1,_id:1}).limit(50).toArray(),
      best.countDocuments(filter),
    ]);
    const rows=leaders.map((b,i)=>row(b,period,id,i+1));
    const self=rows.find(r=>r.mine)??await position(best,filter,period,id);
    return json({rows,total,self,asOf:now});
  }catch(e){return unavailable(e);}
}

async function payload(req:NextRequest){
  const maxSize=175000;
  if(Number(req.headers.get("content-length"))>maxSize)return;
  const reader=req.body?.getReader();
  if(!reader)return;
  let total=0;
  const parts:Uint8Array[]=[];
  while(true){
    const {value,done}=await reader.read();
    if(done)break;
    if((total+=value.byteLength)>maxSize){await reader.cancel();return;}
    parts.push(value);
  }
  return JSON.parse(Buffer.concat(parts).toString()) as Record<string,unknown>;
}

export async function POST(req:NextRequest){
  const source=req.headers.get("origin");
  // Next may normalize loopback or deployment hostnames in nextUrl.
  const hostOrigin=req.nextUrl.protocol+"//"+req.headers.get("host");
  if(!req.headers.get("content-type")?.startsWith("application/json")||
     (source&&source!==req.nextUrl.origin&&source!==hostOrigin)||req.headers.get("sec-fetch-site")==="cross-site"){
    return json({error:"Start a game on this site first."},403);
  }
  const body=await payload(req).catch(()=>undefined);
  if(!body||!isGame(body.game))return json({error:"Invalid game request."},400);
  const {game,action}=body;
  const key=identity(req)??(action==="start"?secret():null);
  if(!key)return json({error:"Allow site cookies and start a new run."},403);
  const id=digest(game+key);
  const now=Date.now();
  try{
    const {runs,best,limits}=await store();
    if(action==="start"){
      const pilot=body.pilot;
      if(typeof pilot!=="number"||!Number.isInteger(pilot)||!TEAMS[pilot])return json({error:"Choose a pilot."},400);
      // Short-lived, hashed per-minute buckets. The leaderboard never stores IP addresses.
      const net=req.headers.get("x-real-ip")||req.headers.get("x-forwarded-for")?.split(",")[0]||"local";
      const bucket=await limits.findOneAndUpdate({_id:digest(net+":"+Math.floor(now/60000))},
        {$inc:{count:1},$setOnInsert:{expires:new Date(now+120000)}},{upsert:true,returnDocument:"after"});
      if(bucket&&bucket.count>90)return json({error:"Too many starts. Try again in a minute."},429);
      const ticket=secret();
      await runs.insertOne({_id:digest(ticket),game,player:id,pilot,started:now,expires:new Date(now+TWO_HOURS)});
      const response=json({ticket});
      response.cookies.set(COOKIE,key,{path:"/",sameSite:"lax",httpOnly:true,secure:req.nextUrl.protocol==="https:",maxAge:31536000});
      return response;
    }
    if(action==="remove"){
      await runs.deleteMany({game,player:id,claim:{$exists:true}});
      await best.deleteOne({_id:id,game});
      return json({removed:true});
    }
    if(action!=="submit"||!validId(body.ticket)||!Array.isArray(body.inputs)||"score" in body){
      return json({error:"Invalid run. Please play again."},400);
    }
    const name=typeof body.name==="string"?body.name.trim().toUpperCase():"";
    if(!nameRule.test(name))return json({error:nameHint},400);
    if(/^(ADMIN|SUPPORT|MODERATOR|AIWARS|OFFICIAL|STAFF)(?:[^A-Z]|$)/.test(name)){
      return json({error:"That name is reserved. Try a different one."},400);
    }
    const ticket={_id:digest(body.ticket),game,player:id,expires:{$gt:new Date(now)}};
    const run=await runs.findOne(ticket);
    if(!run)return json({error:"Run expired. Play again to post a new score."},410);
    const claim=digest(JSON.stringify([name,body.inputs]));
    const duplicate=async()=>{
      const posted=await runs.findOne({...ticket,claim,posted:{$exists:true}});
      if(posted){
        const self=await position(best,{game},"all",id);
        if(self)return json({self});
      }
      return json({error:"This run has already been submitted."},409);
    };
    if(run.claim)return await duplicate();
    const result=game==="scale"?replayScale(body.inputs):replayRace(body.inputs);
    if(!result||result.score<1||result.elapsed>now-run.started+900){
      return json({error:"Couldn’t verify this run. Try another round."},422);
    }
    // Commit the run once, then update both bests atomically. Retried requests
    // can repair a failed write without awarding a second result.
    const used=await runs.updateOne({...ticket,claim:{$exists:false}},{$set:{claim}});
    if(!used.modifiedCount)return await duplicate();
    const mark={name,pilot:run.pilot,score:result.score,detail:result.detail,at:now};
    const day=now-now%DAY;
    const wins=(period:Period)=>({$gt:[result.score,{$ifNull:["$"+period+".score",-1]}]});
    try{
      await best.updateOne({_id:id},[{$set:{
        game,
        all:{$cond:[wins("all"),mark,"$all"]},
        today:{$cond:[{$or:[{$lt:[{$ifNull:["$today.at",0]},day]},wins("today")]},mark,"$today"]},
      }}],{upsert:true});
      await runs.updateOne({...ticket,claim},{$set:{posted:now}});
    }catch(e){
      await runs.updateOne({...ticket,claim},{$unset:{claim:1,posted:1}}).catch(()=>{});
      throw e;
    }
    return json({self:await position(best,{game},"all",id)});
  }catch(e){return unavailable(e);}
}
