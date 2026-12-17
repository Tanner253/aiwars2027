// Run against a local production build with an isolated test database.
// Keep the host fixed so these tests cannot create records on a live site.
import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";

const origin="http://127.0.0.1:3328";
const api=origin+"/api/scores/";
function browser(){
  let cookie="";
  async function request(data,status=200){
    const res=await fetch(api,{
      method:"POST",redirect:"error",
      headers:{"content-type":"application/json",origin,cookie},body:JSON.stringify(data)
    });
    const body=await res.json();
    assert.equal(res.status,status,body.error);
    if(res.headers.has("set-cookie")){
      assert.match(res.headers.get("set-cookie"),/HttpOnly/i);
      cookie=res.headers.get("set-cookie").split(";")[0];
    }
    return body;
  }
  async function board(game,period="all"){
    const res=await fetch(api+"?game="+game+"&period="+period,{headers:{cookie},redirect:"error"});
    assert.equal(res.status,200);
    assert.match(res.headers.get("cache-control"),/no-store/);
    return res.json();
  }
  return {
    request,board,
    start:async game=>(await request({action:"start",game,pilot:2})).ticket,
    remove:game=>request({action:"remove",game})
  };
}

test("a completed run belongs to one browser, one game and one best per period",async t=>{
  const one=browser(),two=browser();
  const scale=await one.start("scale");
  const other=await two.start("scale");
  const race=await one.start("race");
  t.after(async()=>{
    await Promise.all([one.remove("race"),one.remove("scale"),two.remove("scale")]);
  });
  const first={action:"submit",name:"PITTEST1",game:"scale",ticket:scale,inputs:[160,311,313,314]};
  const second={...first,name:"PITTEST2",ticket:other};
  const drive={...first,game:"race",ticket:race,inputs:[0,93]};
  await two.request(first,410);
  await one.request({...first,game:"race"},410);
  await one.request({...first,name:"<test>"},400);
  await one.request({...first,score:999},400);
  await one.request({...first,inputs:[5,4]},422);
  await one.request({...drive,inputs:[0,93,0,1]},422);
  const slow=await one.start("scale");
  const before=await one.board("scale");
  assert.equal(before.self,null);
  await wait(3650);
  const result=await one.request(first);
  assert.equal(result.self.score,5);
  assert.equal(result.self.detail,3);
  assert.equal(result.self.pilot,2);
  // Identical retries recover a lost response. A different submission is rejected.
  assert.deepEqual((await one.request(first)).self,result.self);
  await one.request({...first,name:"ANOTHER"},409);
  assert.equal((await two.request(second)).self.rank,result.self.rank+1);
  assert.equal((await one.request(drive)).self.score,250);
  assert.equal((await two.board("race")).self,null);
  await one.request({...first,name:"RENAME",ticket:slow,inputs:[104,116]});
  for(const period of ["all","today"]){
    const board=await one.board("scale",period);
    assert.equal(board.self.name,"PITTEST1");
    assert.equal(board.self.score,5);
    assert.equal(board.self.mine,true);
    assert.equal(board.self.detail,3);
    if(period==="all")assert.equal(board.total,before.total+2);
    for(const row of board.rows){
      assert.deepEqual(Object.keys(row).sort(),["at","detail","mine","name","pilot","rank","score","tag"]);
    }
  }
  await one.remove("scale");
  assert.equal((await one.board("scale")).self,null);
  assert.equal((await one.board("race")).self.score,250);
  assert.equal((await two.board("scale")).self.name,"PITTEST2");
});
