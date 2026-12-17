// A perspective particle field. Embers cool as they rise, with a short
// velocity-dependent streak. Pointer motion displaces only the near layer.
export function startSparks(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const hero=canvas.parentElement!;
  const art=hero.querySelector<HTMLElement>(".race-hero-art")!;
  const coin=hero.querySelector<HTMLElement>(".relic")!;
  let width=0, height=0, cx=0, cy=0, eyeY=0, eyeGap=0, size=0, ox=0, oy=0;
  let time=0, pulse=-.38, last=0, frame=0, visible=false, force=0;
  let targetX=0,targetY=0,dx=0,dy=0;
  const rand=Math.random;
  const sparks=Array.from({length:180},()=>({
    phase:rand(),depth:.45+rand()*1.9,drift:rand()*2-1,wind:rand()*2-1,
    lift:.17+rand()*.36, heat:rand(), offset:rand()-.5
  }));
  const glow=document.createElement("canvas");
  glow.width=glow.height=128;
  const g=glow.getContext("2d")!;
  const gradient=g.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,"#fff4ae");
  gradient.addColorStop(.09,"#ff9c32cf");
  gradient.addColorStop(.3,"#ff43025a");
  gradient.addColorStop(1,"#ff290000");
  g.fillStyle=gradient;g.fillRect(0,0,128,128);

  function resize(){
    const r=canvas.getBoundingClientRect(), a=art.getBoundingClientRect(), c=coin.getBoundingClientRect();
    width=r.width; height=r.height; ox=r.left;oy=r.top;
    const dpr=Math.min(1.5,devicePixelRatio);
    canvas.width=width*dpr;canvas.height=height*dpr;
    ctx!.setTransform(dpr,0,0,dpr,0,0);
    cx=c.left+c.width*.5-ox;
    cy=c.top+c.height*.5-oy;
    size=c.width;
    const iw=Math.max(a.width,a.height*1921/819);
    eyeGap=iw*.09;
    eyeY=a.top-oy+.43*a.height+(.37-.43)*iw*819/1921;
  }
  function pointer(e:PointerEvent){
    const r=canvas.getBoundingClientRect();
    targetX=(e.clientX-r.left-width*.5)/width;
    targetY=(e.clientY-r.top-height*.5)/height;
  }
  function leave(){targetX=targetY=0}
  function light(){force=1; if(pulse>1.2) pulse=0}
  // Two charged filaments follow the visors down to the rim. A smooth wave
  // runs along each filament so the sparks move without random flashes.
  function filament(c:CanvasRenderingContext2D,side:number,x:number,t:number) {
    if(t<=0 || t>=1) return;
    const power=Math.sin(t*Math.PI);
    const toX=cx+side*size*.21;
    const toY=cy-size*.21;
    const end=Math.min(1,t*2.45);
    const from=Math.max(0,(t-.54)*2.18);
    const w=Math.max(.62,size/165);
    for (let strand=0;strand<2;strand++) {
      let ax=x, ay=eyeY;
      c.beginPath();
      for (let k=0;k<=35;k++) {
        const q=from+(end-from)*k/35;
        const envelope=Math.sin(q*Math.PI);
        const off=Math.sin(q*21-17*t+side)+.57*Math.cos(q*38+24*t)+.4*Math.cos(q*85-12*t);
        ax=x+(toX-x)*q+side*size*envelope*(.024*off-.065+strand*.075);
        ay=eyeY+(toY-eyeY)*q+size*envelope*(.01*off-.034);
        c.lineTo(ax,ay);
      }
      for (const [color,thickness,alpha] of [["#ff3a03",9,.13],["#ff660a",3,.48],["#ffd98a",1,.9]] as const) {
        c.globalAlpha=alpha*power*(strand===1?.55:1);
        c.strokeStyle=color;
        c.lineWidth=thickness*w;
        c.stroke();
      }
      const radius=w*(12+28*power);
      c.globalAlpha=power*.82;
      c.drawImage(glow,ax-radius,ay-radius,radius*2,radius*2);
    }
  }
  function render(now:number){
    frame=0;
    if(!visible || document.hidden) return;
    frame=requestAnimationFrame(render);
    if(now-last<1000/40) return;
    const dt=Math.min(.05,(now-last)/1000);
    last=now;time+=dt;pulse=(pulse+dt)%7.5;force*=Math.exp(-2.8*dt);
    dx+=(targetX-dx)*.12;dy+=(targetY-dy)*.12;
    const c=ctx!;
    c.clearRect(0,0,width,height);
    c.globalCompositeOperation="lighter";
    const h=size*2.9;
    const charge=Math.pow(Math.max(0,Math.cos(time*1.43)),8);
    for(const side of [-1,1]){
      const x=cx+side*eyeGap;
      filament(c,side,x,pulse);
      c.globalAlpha=.36+.32*charge+.24*force;
      c.drawImage(glow,x-size*.39,eyeY-size*.3,size*.78,size*.6);
      c.globalAlpha=.2+.46*charge+.22*force;
      c.drawImage(glow,x-size*.9,eyeY-2,size*1.8,4);
    }
    c.globalAlpha=.3+.12*Math.cos(time*3)+.3*force;
    c.drawImage(glow,cx-size*1.15,cy-size*1.15,size*2.3,size*2.3);
    for(const p of sparks) {
      const age=(p.phase+time*p.lift*.52)%1;
      const scale=1/p.depth;
      const flow=(p.wind*.32+Math.sin(age*6+p.phase*90)*.1)*age;
      const vx=flow+p.drift*(.3+age*.75+force*.3);
      const x=cx+(p.offset*.36+vx)*h*scale+dx*40*scale;
      const y=cy+h*(.38-age*.96)*scale+dy*35*scale;
      if(x<0 || x>width || y<0 || y>height || (width<741 && y>cy+size*.75)) continue;
      const fade=Math.min(1,age*10,(1-age)*4);
      c.globalAlpha=Math.max(0,fade*(.28+p.heat*.65));
      const w=(.35+.56*p.heat)*scale;
      c.fillStyle=p.heat>.62?"#ffb64e":"#f04309";
      c.beginPath();
      c.ellipse(x,y,w*.83,w*(1.25+2.5*p.heat+force*8),Math.atan(vx),0,Math.PI*2);
      c.fill();
      if(p.heat>.48)c.drawImage(glow,x-w*6,y-w*6,w*12,w*12);
    }
    c.globalAlpha=1;
  }
  function schedule(){if(visible && !frame && !document.hidden)frame=requestAnimationFrame(render)}
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()});
  observer.observe(hero);
  const dimensions=new ResizeObserver(resize);dimensions.observe(hero);resize();
  hero.addEventListener("pointermove",pointer);
  hero.addEventListener("pointerleave",leave);
  coin.addEventListener("pointerenter",light);
  document.addEventListener("visibilitychange",schedule);
  return ()=>{
    cancelAnimationFrame(frame);observer.disconnect();dimensions.disconnect();
    hero.removeEventListener("pointermove",pointer);
    hero.removeEventListener("pointerleave",leave);
    coin.removeEventListener("pointerenter",light);
    document.removeEventListener("visibilitychange",schedule);
    ctx.clearRect(0,0,width,height);
  };
}
