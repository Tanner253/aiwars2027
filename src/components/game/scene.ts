import { FIELD, height, type World } from "./stack";

type Pen = CanvasRenderingContext2D;
const INK = "#080c29";
const GOLD = "#ffe334";
const PINK = "#ff398b";
const CYAN = "#58faff";
export const PALETTE = ["#45ffd5", "#ff8941", "#ffe055", "#569dff", "#ff4caa"];

function poly(c: Pen, fill: string, ...p: number[]) {
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i+1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

function glow(c: Pen, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0,7) + "00");
  c.fillStyle = g;
  c.fillRect(x-r,y-r,2*r,2*r);
}

// The front panel spans the exact collision width. Depth projects to the right
// and up so the moving and stationary leading edges stay perfectly aligned.
function rack(c: Pen, width: number, h: number, light: string, active: boolean, text: string, t: number, preview = false) {
  const d = Math.min(width * .23, h * (preview ? 1.8 : .68));
  const b = d * (preview ? .72 : .58);
  const face = c.createLinearGradient(0,0,0,h);
  face.addColorStop(0, active ? "#ffff93" : "#a7bdd8");
  face.addColorStop(.12, active ? "#ffe935" : "#8194c1");
  face.addColorStop(.15, active ? "#ffd714" : "#394569");
  face.addColorStop(.8, active ? "#fa9018" : "#23294c");
  face.addColorStop(.85, active ? "#a54215" : "#11152f");
  face.addColorStop(1, INK);

  // Tapered keyline, heatsink cover, vents, connector bay and lit end rails.
  poly(c, INK, -1,-1, d,-b-2, width+d+1,-b-2, width+d+1,h-b, width,h+1,-1,h+1);
  poly(c, active ? "#fff4a5" : "#a1b6e4", 0,0,d,-b,width+d,-b,width,0);
  if (width > 22) {
    c.save();
    c.transform(1, 0, -d/b, 1, 0, 0);
    c.fillStyle = active ? "#fcad32" : "#415380";
    c.fillRect(4,-b*.85,width-8,b*.72);
    c.fillStyle = active ? "#ffdb50" : "#6379a4";
    c.fillRect(width*.27,-b*.83,width*.46,b*.62);
    c.fillStyle = INK;
    for (let i=8;i<width*.24;i+=4) {
      c.fillRect(i,-b*.74,2,b*.46);
      c.fillRect(width-i-2,-b*.74,2,b*.46);
    }
    if (width>55) {
      c.fillStyle = "#fff8";
      c.fillRect(width*.3,-b*.72,width*.38,1);
      c.fillStyle = active ? "#c46721" : "#283765";
      c.fillRect(width*.3,-b*.36,width*.38,1);
      for (let i=0;i<4;i++) c.fillRect(width*.44+i*4, -b*.65,2,b*.22);
    }
    c.restore();
  }
  poly(c,active ? "#98374b" : "#202044", width,0,width+d,-b,width+d,h-b,width,h);
  poly(c,active ? "#ffbd23" : "#a13977", width,0,width+d,-b,width+d,3-b,width,3);
  if (d > 4) {
    c.save();
    c.transform(1,-b/d,0,1,width,0);
    for (let x=2; x<d-1;x+=3) {
      c.fillStyle = "#0f1031";
      c.fillRect(x,h*.22,1.5,h*.53);
    }
    c.fillStyle = "#f9539f";
    c.fillRect(d-2,2,1,h*.7);
    c.restore();
  }
  c.fillStyle = face;
  c.fillRect(0,0,width,h);
  c.fillStyle = light;
  c.fillRect(0,.8,width,Math.min(2,h*.12));
  if (width<13) return;
  const panel = Math.round(h*.2);
  const ph = h*.58;
  c.fillStyle = "#0a102c";
  c.fillRect(3,panel,width-6,ph);
  c.fillStyle = active ? "#ffee87" : "#829ab8";
  for (const x of [1,width-2]) c.fillRect(x,h*.33,1,h*.27);
  if (width<36) {
    c.fillStyle = light;
    c.fillRect(5,h*.45,width-10,2);
    return;
  }
  const readout = width>90 && h>16 ? Math.min(40,h*1.45) : 0;
  const start = h*.69;
  for (let x=start+4;x<width-readout-10;x+=4) {
    c.fillStyle = "#374062";
    c.fillRect(x,panel+1,2,ph-2);
    c.fillStyle = active ? "#ff9d29" : "#667596";
    c.fillRect(x,panel+1,2,ph*.4);
  }
  for (let i=0;i<3;i++) {
    c.fillStyle = i===0 ? light : (Math.sin(t*5+i)>-.3 ? CYAN : "#2d758d");
    c.fillRect(6,panel+2+i*ph*.29,Math.min(width-11,start-4),Math.max(1,ph*.16));
  }
  if (readout) {
    c.font = "bold " + Math.min(11, h*.34) + "px monospace";
    c.fillStyle = active ? "#fff58e" : "#d1ebff";
    c.textAlign = "right";
    c.textBaseline = "middle";
    c.fillText(text,width-8,h*.51,readout-3);
  }
  c.fillStyle = light;
  c.fillRect(4,h*.82,width-8,Math.max(1,h*.056));
  c.fillStyle = "#fff9";
  c.fillRect(5+((t*.34)%1)*(width-18),h*.82,7,1);
}

function sky(c: Pen, W: number, H: number, t: number, lift: number) {
  // A slower, nearer skyline rises against the painted horizon.
  for (let layer=0;layer<2;layer++) {
    const size = 13 + layer*12;
    for(let i=0;i<W/size+1;i++){
      const phase = Math.abs(Math.sin((i+5)*28.73 + layer*9));
      const x = i*size-4;
      const y = H*(.79 + layer*.09 + .12*phase) + lift*(.4+layer*.55);
      if (y>H) continue;
      c.fillStyle = layer ? "#0d1333" : "#34205bbd";
      c.fillRect(x,y,size-1,H-y);
      c.fillRect(x+4,y-4,size*.43,4);
      c.fillRect(x+5,y-15,1,15);
      c.fillStyle = PINK;
      c.fillRect(x+5,y-15,1,1);
      for (let j=0;j<8;j++) {
        c.fillStyle = j%3===0 ? "#ffc482aa" : "#aab9f579";
        c.fillRect(x+3+(j%2)*5,y+5+j*6,3+(i%3)*1.5,2);
      }
    }
  }
  for(let i=0;i<45;i++){
    const x=(W*(i*.317%1) + Math.sin(i+t*.4)*7);
    const y=(H*(1+((i*.633)%1)) - (t*(5+i%7))%H)%H;
    c.fillStyle=i%3===1 ? "#fff8c5d0" : "#ffffff80";
    const s=i%9===0 ? 2:1;
    c.fillRect(x,y,s,s);
  }
  for(let i=0;i<3;i++){
    const x=((t*(.2+i*.037)+i*.38)%1)*(W+420)-200;
    const y=H*(.52-i*.048)-x*.22;
    const length=90+i*18;
    const g=c.createLinearGradient(x-length,y,x,y);
    g.addColorStop(0,"#fff0");
    g.addColorStop(.88,i===0 ? PINK : "#fff9bb");
    g.addColorStop(1,"#fff");
    c.strokeStyle=g;
    c.lineWidth=i===1?2.2:1.2;
    c.beginPath();
    c.moveTo(x-length,y+length*.22);
    c.lineTo(x,y);
    c.stroke();
    glow(c,x,y,8,"#ffffdbcc");
  }
}

// At higher layers, the skyline slips below an illuminated planetary horizon.
// Camera height drives the transition, so it freezes naturally on pause.
function orbit(c: Pen, W: number, H: number, altitude: number, t: number) {
  if (altitude <= 0) return;
  const climb = Math.min(1, altitude / 19);
  c.save();
  c.globalAlpha = climb;
  const night = c.createLinearGradient(0, 0, 0, H);
  night.addColorStop(0, "#060725");
  night.addColorStop(.55, "#2a246c");
  night.addColorStop(.9, "#5143aa");
  night.addColorStop(1, "#ef628f");
  c.fillStyle = night;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 104; i++) {
    const x = ((i * 29.97) % 1) * W;
    const y = ((i * .607 + altitude * .006) % 1) * H;
    c.fillStyle = i % 5 === 1 ? CYAN : "#fff";
    c.globalAlpha = climb * (.57 + .32 * Math.sin(t * 1.4 + i));
    c.fillRect(x, y, 1.5, 1.5);
  }
  c.globalAlpha = climb;
  const r = Math.max(W * 1.35, H);
  const x = W * .84;
  const y = H * (1.08 - climb * .38) + r;
  const planet = c.createRadialGradient(x,y,r*.75,x,y,r+34);
  planet.addColorStop(0, "#18164d");
  planet.addColorStop(.69, "#2044a6");
  planet.addColorStop(.82, "#54ddff");
  planet.addColorStop(.85, "#fffbd8");
  planet.addColorStop(.86, "#79ecfaac");
  planet.addColorStop(1, "#75eaff00");
  c.fillStyle = planet;
  c.fillRect(0,0,W,H);
  c.restore();
}

export function preview(c: Pen, W: number,H: number,t: number,light:string) {
  c.clearRect(0,0,W,H);
  sky(c,W,H,t,0);
  const u = Math.min(W/400,H/300);
  c.save();
  c.translate(W/2-14*u,H*.84);
  c.scale(u,u);
  c.transform(1,.105,0,1,0,0);
  glow(c,0,8,135,"#ff22618a");
  for(let i=0;i<4;i++){
    const x = -83 + (i===3 ? 24*Math.sin(t*1.4) : i===2 ? 9 : 0);
    const y = -i*29 - (i===3 ? 14 + Math.cos(t*2)*5 : 0);
    c.save();
    c.translate(x,y);
    rack(c,166,28,i===3?GOLD:light,i===3,"0"+(i+1),t+i*.21,true);
    c.restore();
  }
  c.restore();
}

export function draw(c: Pen,W:number,H:number,w:World,light:string,code:string,motion:boolean) {
  const t=motion ? w.t : 0;
  const h=height(w);
  const age=w.t-w.landedAt;
  const unit=W/(FIELD+16);
  const ox=8*unit;
  const floor=H-Math.min(52,H*.115);
  const bh=Math.min(43,floor/13.4);
  const bounce=motion && age<.32 ? Math.sin(age*32)*Math.exp(-age*12)*bh*.19 : 0;
  const sy=(y:number)=>floor-(y+1-w.cam)*bh+bounce;
  const top=w.stack[h];
  c.clearRect(0,0,W,H);
  orbit(c,W,H,w.cam,t);
  sky(c,W,H,t,w.cam*bh*.16);
  const shade=c.createLinearGradient(0,0,0,H);
  shade.addColorStop(0,"#080b29d0");
  shade.addColorStop(.42,"#20194712");
  shade.addColorStop(1,"#090a26a1");
  c.fillStyle=shade;
  c.fillRect(0,0,W,H);

  for(let j=Math.floor(w.cam);j<w.cam+10;j++) {
    const length = j%3 ? 5 : 12;
    c.fillStyle="#fff9";
    c.fillRect(0,sy(j),length,1);
    c.fillRect(W-length,sy(j),length,1);
  }
  const base=sy(0)+bh;
  if(base<H) {
    c.fillStyle="#0b102b";
    c.fillRect(0,base,W,H-base);
    c.fillStyle=CYAN;
    c.fillRect(0,base,W,2);
    c.fillStyle="#273053";
    for(let x=-5;x<W;x+=16)poly(c,"#374265",x,base+4,x+8,base+4,x+4,base+10,x-4,base+10);
  }

  for(let i=Math.max(0,Math.floor(w.cam)-3);i<=h;i++){
    const block=w.stack[i];
    const landing=motion && i===h ? Math.max(0,1-age/.09)**2 : 0;
    const y=sy(i)-landing*bh*.5;
    c.save();
    c.translate(ox+block.x*unit,y);
    rack(c,block.w*unit,bh,block.perfect?GOLD:light,false, i ? "L"+String(i).padStart(2,"0") : code,t+i*.08);
    c.restore();
  }

  if (motion && age<.42) {
    const p=age/.42;
    c.save();
    c.globalAlpha=1-p;
    const color=top.perfect ? GOLD : CYAN;
    const cx=ox+(top.x+top.w/2)*unit;
    glow(c,cx,sy(h)+bh,45+p*30,color+"aa");
    c.strokeStyle=color;
    c.lineWidth=2*(1-p);
    c.beginPath();
    c.ellipse(cx,sy(h)+bh,top.w*unit*.45+p*80,5+p*9,0,0,Math.PI*2);
    c.stroke();
    c.restore();
  }

  if (motion) for(const f of w.falling) {
    c.save();
    const width=f.w*unit;
    c.translate(ox+f.x*unit+width/2,sy(f.y)+bh/2);
    c.rotate(f.rot*.67);
    c.translate(-width/2,-bh/2);
    c.globalAlpha=Math.min(1,f.life);
    rack(c,width,bh,PINK,true,"",t);
    c.restore();
  }

  if (!w.over) {
    const y=sy(h+1)-bh*.5;
    const x=ox+top.x*unit;
    const width=top.w*unit;
    const guide = c.createLinearGradient(0,y,0,y+bh*1.4);
    guide.addColorStop(0,"#02123500");
    guide.addColorStop(1,"#02123577");
    c.fillStyle=guide;
    c.fillRect(x,y,width,bh*1.4);
    c.strokeStyle="#d6ffff";
    c.lineWidth=1.7;
    c.setLineDash([4,4]);
    for (const edge of [x,x+width]) {
      c.beginPath();
      c.moveTo(edge,y-bh*.9);
      c.lineTo(edge,y+bh*1.5);
      c.stroke();
    }
    c.setLineDash([]);
    c.save();
    c.translate(ox+w.cur.x*unit,y);
    rack(c,w.cur.w*unit,bh,GOLD,true,code,t);
    c.restore();
  }
  for(const s of w.sparks){
    c.globalAlpha=Math.min(1,s.life*3);
    c.fillStyle=s.vx>0 ? "#fffab7" : "#fff";
    c.fillRect(ox+s.x*unit,sy(s.y)+bh,Math.sign(s.vx)*s.life*11,2.2);
  }
  c.globalAlpha=1;

  const size=Math.min(H*.115,72);
  c.save();
  c.translate(W/2+size*.05,H*.032);
  c.transform(1,0,-.14,1,0,0);
  if(motion) {
    const k=1+Math.max(0,.19-age)*.72;
    c.scale(k,k);
  }
  c.lineJoin="round";
  c.textBaseline="top";
  c.textAlign="center";
  c.font=size+"px Anton, Impact, sans-serif";
  c.lineWidth=6;
  c.strokeStyle=INK;
  c.strokeText(String(w.score),0,0);
  c.fillStyle=top.perfect ? GOLD : "#fff";
  c.fillText(String(w.score),0,0);
  c.restore();
  c.fillStyle="#fff";
  c.textAlign="center";
  c.font="bold 12px monospace";
  c.fillText(h+(h===1?" LAYER":" LAYERS"),W/2,H*.032+size+10);

  if (w.award || w.pop || age<.48) {
    c.save();
    const p=w.award ? (w.t - w.award.at)/1.1 : w.pop ? w.pop.t/.9 : age/.48;
    const text=w.award ? w.award.text.toUpperCase() : w.pop ? w.pop.text.toUpperCase()+"  +2" : "+1";
    const y=Math.max(H*.23 + 38,sy(h+3.35)-(motion?p*19:0));
    c.translate(W/2,y);
    c.transform(1,0,-.15,1,0,0);
    c.lineJoin="round";
    c.globalAlpha=motion ? Math.min(1,(1-p)*4):1;
    c.font=Math.min(bh*.88,33)+"px Anton, Impact, sans-serif";
    if (w.award) {
      const span = c.measureText(text).width/2 + 14;
      const half = Math.min(23,bh*.68);
      if (motion) {
        const k = 1 + .19 * Math.sin(p * 15) * Math.exp(-p * 5);
        c.scale(k,k);
      }
      c.translate(0, -half*.46);
      c.fillStyle=PINK;
      c.fillRect(-span+5,-half+4,span*2,half*2);
      c.fillStyle=INK;
      c.fillRect(-span,-half,span*2,half*2);
      for (const side of [-1,1]) {
        c.fillStyle=GOLD;
        for(let i=0;i<3;i++) c.fillRect(side*(span+11+i*7),-half,side*4,half*2);
      }
      c.textBaseline="middle";
    }
    c.strokeStyle=INK;
    c.lineWidth=5;
    c.strokeText(text,0,0);
    c.fillStyle=w.pop || w.award ? GOLD : "#fff";
    c.fillText(text,0,0);
    c.restore();
  }
}
