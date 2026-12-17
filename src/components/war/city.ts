import * as THREE from "three";
import { TEAMS } from "@/config/candidates";
import { emblems } from "../emblems";

// One 240 m stretch, in the track's coordinate system. All illuminated surfaces
// are baked into the geometry and maps, so each copy takes four draw calls.
const neon = ["#30edff", "#ff468a", "#ff7132", "#9582ff", "#59bfff", "#ffe393"];
const TAU = Math.PI * 2;
type Tile = [number, number, number, number];
type Random = () => number;

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return { ctx, map };
}

// Four building cladding styles. Floor lighting is clustered by tenant rather
// than switching individual windows on at random.
function facades(random: Random) {
  const { ctx: c, map } = surface(1024, 2048);
  const glass = ["#111933", "#1a1940", "#101835", "#191d39"];
  const lit = ["#70c5f9", "#b1ccf1", "#f69cb0", "#af9dfa", "#ffa571", "#5cf0fa"];
  for (let type = 0; type < 4; type++) {
    const left = type * 256;
    c.fillStyle = glass[type];
    c.fillRect(left, 0, 256, 2048);
    const step = [16, 32, 8, 16][type];
    for (let row = 0; row < 128; row++) {
      const y = row * 16;
      const tint = lit[Math.floor(random() * lit.length)];
      const active = random() < .32;
      c.fillStyle = row % 6 === 0 ? "#090f27" : "#151830";
      c.fillRect(left, y, 256, 15);
      c.fillStyle = "#3c4170";
      c.fillRect(left, y + 15, 256, 1);
      let on = false;
      for (let i = 0; i < 256; i += step) {
        const x = left + i;
        if (random() < .52) on = random() < (active ? .68 : .1);
        const height = type === 3 ? 5 : 10;
        c.globalAlpha = .44 + random() * .56;
        c.fillStyle = on ? tint : random() < .77 ? glass[type] : "#28365b";
        c.fillRect(x + 1, y + 3, step - 2, height);
        c.globalAlpha = 1;
        if (on) {
          c.fillStyle = "#ffffff65";
          c.fillRect(x + 2, y + 3, step - 4, 2);
          c.fillStyle = "#10132c80";
          if (random() < .35) c.fillRect(x + 2, y + 6, step - 4, 2);
          c.fillRect(x + step * .52, y + 3, 1, height);
        }
      }
    }
    for (let i = 0; i < 256; i += type === 2 ? 32 : 64) {
      c.fillStyle = "#101126";
      c.fillRect(left + i, 0, type === 0 ? 5 : 2, 2048);
      c.fillStyle = "#3e4367";
      c.fillRect(left + i, 0, 1, 2048);
    }
    const sheen = c.createLinearGradient(left,0,left + 256,0);
    sheen.addColorStop(0, "#7ca2ff21");
    sheen.addColorStop(.25, "#4c48bc0c");
    sheen.addColorStop(.6, "#20144103");
    sheen.addColorStop(1, "#ff4d911e");
    c.fillStyle = sheen;
    c.fillRect(left,0,256,2048);
  }
  map.anisotropy = 4;
  return map;
}

function graphics() {
  const { ctx:c, map } = surface(2048,2048);
  const mark = new Path2D("M0 38 20 5h9l-1 18L39 5h8L27 38h-8l1-18L9 38zM31 38 51 5h7L38 38z");
  const tiles: Tile[] = [];
  function panel(x:number,y:number,w:number,h:number,ink:string,base:string) {
    tiles.push([x+3,y+3,w-6,h-6]);
    c.save();
    c.translate(x,y);
    c.beginPath();
    c.rect(0,0,w,h);
    c.clip();
    c.fillStyle = base;
    c.fillRect(0,0,w,h);
    c.strokeStyle = ink;
    c.lineWidth = 5;
    c.strokeRect(12,12,w-24,h-24);
    c.fillStyle = ink;
    c.shadowBlur = 18;
    c.shadowColor = ink;
    c.textAlign = "center";
    c.textBaseline = "middle";
  }
  function finish(w:number,h:number) {
    c.shadowBlur = 0;
    c.fillStyle = "#00022033";
    for (let y = 0; y<h; y+=6) c.fillRect(0,y,w,2);
    c.restore();
  }
  function symbol(x:number,y:number,scale:number) {
    c.save();
    c.translate(x,y);
    c.scale(scale, scale);
    c.translate(-29,-21.5);
    c.fill(mark);
    c.restore();
  }
  const words = ["AI WARS", "2027", "AW", "RACING", "AI WARS", "27", "AW", "2027"];
  words.forEach((word,i)=>{
    const ink = neon[i%neon.length];
    panel(i*256,0,256,1024,ink,"#0d1130");
    symbol(128,112,2.9);
    if (i===2 || i===6) {
      // Three stacked chase arrows.
      for (let j=0;j<3;j++) {
        c.globalAlpha = 1 - j*.22;
        c.beginPath();
        const y=250+j*182;
        c.moveTo(40,y+72);c.lineTo(128,y);c.lineTo(216,y+72);
        c.lineTo(216,y+155);c.lineTo(128,y+83);c.lineTo(40,y+155);c.fill();
      }
      c.globalAlpha=1;
    } else {
      c.save();
      c.translate(124,535);
      c.rotate(Math.PI/2);
      c.font = '400 176px "Anton", Impact, sans-serif';
      c.fillText(word,0,0,620);
      c.restore();
    }
    c.font='bold 40px monospace';
    c.fillStyle="#fff";
    c.fillText(`0${i+1}`,128,918);
    c.fillStyle=ink;
    c.fillRect(43,964,170,16);
    finish(256,1024);
  });
  for (let i=0;i<8;i++) {
    const lab=TEAMS[i];
    const ink=lab?.stripe ?? neon[i-5];
    panel(i%2*1024,1024+Math.floor(i/2)*256,1024,256,ink,"#11142a");
    if (lab) {
      c.save();
      c.translate(144,128);
      c.scale(5.2,5.2);
      for (const shape of emblems[lab.abbr] ?? []) {
        c.save();
        c.rotate((shape.rotation ?? 0)*Math.PI/180);
        c.translate(-16,-16);
        const p=new Path2D(shape.path);
        if (shape.stroke) { c.lineWidth=shape.stroke;c.stroke(p); }
        else { c.fillStyle=shape.color ?? ink; c.fill(p); }
        c.restore();
      }
      c.restore();
    } else symbol(144,126,3.5);
    c.save();
    c.transform(1,0,-.14,1,0,0);
    c.font='400 148px "Anton", Impact, sans-serif';
    c.fillStyle=lab ? "#e3ffff" : ink;
    c.fillText(lab?.name.toUpperCase() ?? "AI WARS 2027",615,134,634);
    c.restore();
    c.fillRect(259,39,4,178);
    finish(1024,256);
  }
  map.anisotropy=4;
  return {map, tiles};
}

// CPU-batched textured plates. One draw for all buildings, one for signage,
// one additive draw for the optical bloom.
function plates(group: THREE.Group, map: THREE.CanvasTexture<HTMLCanvasElement>, bloom = false) {
  const positions:number[]=[], uv:number[]=[], colors:number[]=[], indices:number[]=[];
  function add(x:number,y:number,z:number,w:number,h:number,yaw:number,
    [u,v,tw,th]:Tile, color:string, shade=1, base=1) {
    const tx=Math.cos(yaw)*w*.5, tz=-Math.sin(yaw)*w*.5;
    const i=positions.length/3;
    positions.push(x-tx,y-h*.5,z-tz,x+tx,y-h*.5,z+tz,x+tx,y+h*.5,z+tz,x-tx,y+h*.5,z-tz);
    const a=u/map.image.width,b=1-(v+th)/map.image.height,d=(u+tw)/map.image.width,e=1-v/map.image.height;
    uv.push(a,b,d,b,d,e,a,e);
    const tint=new THREE.Color(color).multiplyScalar(shade);
    const { r,g,b:blue }=tint;
    colors.push(r*base,g*base,blue*base,r*base,g*base,blue*base,r,g,blue,r,g,blue);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function commit() {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
    geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    const material=new THREE.MeshBasicMaterial({
      map,vertexColors:true,transparent:bloom,depthWrite:!bloom,
      blending:bloom ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    group.add(new THREE.Mesh(geometry,material));
  }
  return { add,commit };
}

export function buildCity(): THREE.Group {
  const city = new THREE.Group();
  city.name = "Skyway district";
  let seed=0x717267;
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  const pick=(items:string[])=>items[Math.floor(random()*items.length)];
  const buildings=plates(city,facades(random));
  const {map,tiles}=graphics();
  const signs=plates(city,map);
  const {ctx,map:halo}=surface(128,128);
  const falloff=ctx.createRadialGradient(64,64,0,64,64,64);
  falloff.addColorStop(0,"#ffffffdf");falloff.addColorStop(.22,"#ffffff63");
  falloff.addColorStop(.55,"#ffffff14");falloff.addColorStop(1,"#ffffff00");
  ctx.fillStyle=falloff;ctx.fillRect(0,0,128,128);
  const glows=plates(city,halo,true);
  function glow(x:number,y:number,z:number,w:number,h:number,color:string,yaw=0) {
    glows.add(x,y,z,w,h,yaw,[0,0,128,128],color);
  }

  const transforms:THREE.Matrix4[]=[], colors:THREE.Color[]=[];
  function block(x:number,y:number,z:number,w:number,h:number,d:number,color:string,yaw=0) {
    const m=new THREE.Matrix4().makeRotationY(yaw);
    m.scale(new THREE.Vector3(w,h,d));
    m.setPosition(x,y,z);
    transforms.push(m);
    colors.push(new THREE.Color(color));
  }

  // Chamfered curtain walls with a narrow structural mullion on each break.
  function shell(x:number, bottom:number, top:number,z:number,w:number,d:number,style:number) {
    const bevel=Math.min(w,d)*.115;
    const perimeter=[
      [-w/2+bevel,d/2],[w/2-bevel,d/2],[w/2,d/2-bevel],[w/2,-d/2+bevel],
      [w/2-bevel,-d/2],[-w/2+bevel,-d/2],[-w/2,-d/2+bevel],[-w/2,d/2-bevel],
    ];
    const h=top-bottom;
    const scale=style===2 ? 9 : 13;
    for(let i=0;i<8;i++) {
      const [ax,az]=perimeter[i], [bx,bz]=perimeter[(i+1)%8];
      const length=Math.hypot(bx-ax,bz-az);
      const tw=Math.min(251,length*scale), th=Math.min(2044,h*scale);
      const uv:Tile=[style*256+2+random()*(252-tw),2+random()*(2044-th),tw,th];
      const light=[.95,.75,.48,.64,.5,.45,.6,.86][i];
      buildings.add(x+(ax+bx)/2,bottom+h/2,z+(az+bz)/2,length,h,
        Math.atan2(az-bz,bx-ax),uv,"#ffffff",light,.13);
      if(i===0 || i===1 || i===2 || i===7)
        block(x+ax,bottom+h/2,z+az,.25,h,.25,"#242744");
    }
    block(x,top,z,w*.94,.55,d*.94,"#242b50");
  }

  const dark="#10152b", steel="#32395a";
  function beacon(x:number,y:number,z:number,height:number) {
    block(x,y+height*.5,z,.16,height,.16,steel);
    block(x,y+height*.23,z,.42,height*.46,.42,dark);
    block(x,y+height,z,.26,.27,.26,"#ff8499");
    glow(x,y+height,z+.2,3,3,"#ff205a");
    glow(x,y+height,z+.22,4,.55,"#ff4044");
  }
  function tower(x:number,z:number,width:number,depth:number,roof:number,tier:number,index:number) {
    const side=Math.sign(x);
    const color=pick(neon);
    const style=Math.floor(random()*4);
    const front=z+depth/2, inner=x-side*width/2;
    const tall=roof>12;
    shell(x,-54,roof,z,width,depth,style);
    // Recessed ventilation bands and offset lift housings.
    block(x,roof-.7,z,width*.97,.84,depth*.98,dark);
    block(x,roof-.74,z,width*.975,.115,depth*.985,color);
    block(x+width*side*.13,roof+1,z,width*.45,2.3,depth*.5,dark);
    for(let i=0;i<3;i++)block(x-side*width*.25,roof+.52,z+depth*(i-1)*.19,width*.18,.88,depth*.13,steel);
    if (tall && random()<.78) {
      const crown=3+random()*10;
      shell(x,roof,roof+crown,z,width*.68,depth*.67,1);
      for(let i=0;i<3;i++)block(x,roof+crown-i*.42,z,width*.69,.12,depth*.68,i===0?color:steel);
      beacon(x,roof+crown,z,4+random()*9);
      beacon(x+width*.16,roof+crown,z+1.6,2+random()*5);
    } else if (random()<.46) beacon(x+width*side*.13,roof+2,z,2+random()*6);

    if(tier>2)return;
    const columnX=x-side*width*.29;
    const lineH=8+random()*19;
    block(columnX,roof-lineH/2-1,front+.12,.74,lineH,.44,dark);
    block(columnX,roof-lineH/2-1,front+.36,.19,lineH,.1,color);
    glow(columnX,roof-lineH/2-1,front+.45,2.9,lineH*1.6,color);
    if(tier===0)return;
    const count=style===3 ? 3 : 1;
    for(let i=0;i<count;i++) {
      const y=roof-4.8-i*1.15;
      block(x,y,z,width*1.016,.19,depth*1.016,steel);
      block(x,y+.13,z,width*1.015,.14,depth*1.015,color);
      glow(x,y+.13,front+.31,width*1.6,1.5,color);
      glow(inner-side*.3,y+.13,z,depth*1.6,1.5,color,-side*TAU/4);
    }
    if(roof>7 && (index%2===0 || tier===1)) {
      const tile=(index*3+(side>0?3:0)+tier)%8;
      const h=Math.min(18,roof+5),w=h/4;
      const y=roof-h/2+1.5, sx=inner-side*.6,sz=front+.28;
      const yaw=-side*.39;
      for(const dy of [-h*.31,h*.31])block(inner+side*.6,y+dy,front-.85,4,.28,.34,steel);
      block(sx,y,sz,w+.28,h+.26,.44,dark,yaw);
      signs.add(sx-side*.11,y,sz+.26,w,h,yaw,tiles[tile],"#ffffff");
      glow(sx,y,sz+.65,w*2.1,h*1.62,neon[tile%neon.length],yaw);
    }
  }

  // Low service blocks, alternating front towers, then progressively taller
  // silhouettes beyond. Gaps open onto the distant skyline on both sides.
  for(const side of [-1,1]) {
    for(let i=0;i<12;i++){
      const z=-10-i*20;
      tower(side*(16+random()),z,6,12+random()*5,-5-random()*11,0,i);
      const profile=side<0 ? [8,-3,20,2,-6,13,-4,27,6,-5,18,0] : [-3,17,6,23,-6,1,19,-2,10,25,1,-6];
      tower(side*(27+random()*2),z+random()*2-1,11+random()*4,11+random()*5,profile[i],1,i);
    }
    for(let i=0;i<9;i++) {
      const z=-(i+.5)*240/9;
      const high=(i+(side>0?1:0))%3===0;
      tower(side*(46+random()*3),z,15+random()*5,15+random()*8,
        high ? 31+random()*14 : 4+random()*21,2,i);
    }
    for(let i=0;i<8;i++)
      tower(side*(73+random()*8),-15-i*30,16+random()*10,18+random()*9,13+random()*46,3,i);

    // Cantilevered LED boards pitched towards approaching traffic.
    const route=side<0 ? [5,0,2,4] : [1,6,3,7];
    route.forEach((tile,i)=>{
      const yaw=-side*.82;
      const x=side*15.8, y=[8,12,8,11][i], z=-(side>0?32:51)-i*57;
      const ink=TEAMS[tile]?.stripe ?? neon[tile-5];
      block(x,y,z,10.4,2.85,.45,dark,yaw);
      for(const dy of [-1.48,1.48])block(x,y+dy,z,10.5,.12,.34,ink,yaw);
      signs.add(x-side*.22,y,z+.21,10,2.5,yaw,tiles[8+tile],"#ffffff");
      glow(x-side*.28,y,z+.31,15,4.7,ink,yaw);
      for (const n of [-1,1]) {
        const px=x+n*4*Math.cos(yaw),pz=z-n*4*Math.sin(yaw);
        block(px,y-1.7,pz,.23,.55,.23,steel);
        block(px,y-2,pz,1.1,.14,1.1,ink);
        glow(px,y-2.15,pz+.26,2.1,3.8,ink);
      }
    });

    // A pair of service conduits beneath the guideway emphasize parallax.
    for(const dy of [0,-1.35]){
      block(side*13.4,-3.5+dy,-120,.48,.55,240,steel);
      block(side*13.12,-3.42+dy,-120,.12,.085,240,dy ? "#654aaa" : "#1688bc");
    }
    for(let i=0;i<30;i++){
      const z=-4-i*8;
      block(side*13.45,-4.16,z,.85,2.2,.35,dark);
      block(side*13.43,-3.03,z,.76,.14,.4,"#68e4ff");
      glow(side*13.4,-2.9,z+.35,2.7,1.4,"#32bbff");
    }
  }

  const cube=new THREE.BoxGeometry();
  const normals=cube.getAttribute("normal");
  const shades:number[]=[];
  for(let i=0;i<normals.count;i++) {
    const f=normals.getY(i)>0?1.09:normals.getZ(i)>0?1:.6;
    shades.push(f,f,f);
  }
  cube.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  const steelwork=new THREE.InstancedMesh(cube,new THREE.MeshBasicMaterial({vertexColors:true}),transforms.length);
  transforms.forEach((m,i)=>{steelwork.setMatrixAt(i,m);steelwork.setColorAt(i,colors[i]);});
  city.add(steelwork);
  buildings.commit();
  signs.commit();
  glows.commit();
  return city;
}
