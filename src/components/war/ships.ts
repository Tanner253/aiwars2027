import * as THREE from "three";
import { emblems } from "../emblems";

type Point = [number, number, number];
// Longitudinal stations: depth, center x/y, half-beam, half-height.
type Section = [number, number, number, number, number];

const liveries = [
  { id: "OAI", base: 0xf5ffff, stripe: 0x00dba8, light: 0x25ffca, trim: 0x103342, span: 1.13, sweep: .00, fin: .97 },
  { id: "ANT", base: 0xff552b, stripe: 0x491221, light: 0xff652e, trim: 0xffc877, span: 1.16, sweep: -.25, fin: .83 },
  { id: "GOO", base: 0xffd52f, stripe: 0x1747df, light: 0xffd52f, trim: 0x1952ff, span: 1.02, sweep: .13, fin: 1.05 },
  { id: "META", base: 0x258aff, stripe: 0x003ac7, light: 0x33bdff, trim: 0xd6f5ff, span: 1.20, sweep: -.1, fin: .73 },
  { id: "XAI", base: 0x232633, stripe: 0xcad4e7, light: 0xff3a93, trim: 0xf01672, span: 1.09, sweep: .24, fin: 1.04 },
];

// One locally drawn transparent decal atlas per ship. No font or texture requests.
function markings(id: string, number: number) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 1024; canvas.height = 512;
  const c = canvas.getContext("2d");
  if (!c) return null;
  c.fillStyle = "#fff";
  c.save();
  c.translate(256,256);
  c.scale(14,14);
  for (const shape of emblems[id]) {
    c.save();
    c.rotate((shape.rotation ?? 0)*Math.PI/180);
    c.translate(-16,-16);
    const path = new Path2D(shape.path);
    if (shape.stroke) {
      c.lineWidth = shape.stroke;
      c.strokeStyle = "white";
      c.stroke(path);
    } else c.fill(path);
    c.restore();
  }
  c.restore();
  c.translate(770,260);
  c.transform(.8,0,-.18,1,0,0);
  c.textAlign = "center";
  c.font = "900 464px Arial Black, Arial, sans-serif";
  c.fillText("0"+number,0,148);
  const atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 4;
  return atlas;
}

export function buildShip(index: number): THREE.Group {
  const ship = new THREE.Group();
  const { id, base, stripe, light, trim, span, sweep, fin } = liveries[index] ?? liveries[0];
  ship.name = id + " interceptor";
  const exhaust: THREE.Vector3[] = [];
  ship.userData.exhaust = exhaust;

  // Batch all body panels sharing a finish into one flat-shaded mesh.
  const buckets = new Map<THREE.Material, { vertices: number[]; uv: number[] }>();
  const paint = (color: number, metalness = .24, roughness = .28) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, side: THREE.DoubleSide });
  const lit = (color: number) => new THREE.MeshBasicMaterial({ color, toneMapped:false, side:THREE.DoubleSide });
  const shell = paint(base), band = paint(stripe), fascia = paint(trim);
  const steel = paint(0x8b9fb7,.72,.29), carbon = paint(0x161c2a,.44,.45);
  const alloy = paint(0x495264,.55,.27), black = paint(0x060913,.12,.44);
  const glass = paint(0x07132a,.48,.09), reflection = paint(0x25416b,.46,.12);
  glass.emissive.setHex(0x040912);
  const neon = lit(light), core = lit(0xf8ffff), signal = lit(0xff2e4e);
  const decal = new THREE.MeshBasicMaterial({ map: markings(id,index+1), color:0xffffff, transparent:true,
    polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2, depthWrite:false, side:THREE.DoubleSide, toneMapped:false });
  const quad = (mat:THREE.Material, a:Point,b:Point,c:Point,d:Point, tile=0) => {
    let data = buckets.get(mat);
    if (!data) { data = {vertices:[],uv:[]}; buckets.set(mat,data); }
    data.vertices.push(...a,...b,...c,...a,...c,...d);
    if (mat===decal) {
      const u = .5*tile;
      data.uv.push(u,1,u+.5,1,u+.5,0,u,1,u+.5,0,u,0);
    }
  };
  const loft = (mat:THREE.Material, stations: Section[], bevel=.34, top?:THREE.Material, edge?:THREE.Material) => {
    let prev: Point[] | undefined;
    for (const [z,x,y,w,h] of stations) {
      const k = 1-bevel;
      const ring: Point[] = [[-k,1],[k,1],[1,k],[1,-k],[k,-1],[-k,-1],[-1,-k],[-1,k]]
        .map(([u,v])=>[x+u*w,y+v*h,z]);
      if (prev) {
        for(let i=0;i<8;i++) {
          const j=(i+1)%8;
          quad((i===0 ? top : i===1 || i===7 ? edge : null) ?? mat,prev[i],ring[i],ring[j],prev[j]);
        }
      }
      if (!prev || z===stations[stations.length-1][0]) {
        for(let i=1;i<7;i++) quad(mat,ring[0],ring[i],ring[i+1],ring[0]);
      }
      prev=ring;
    }
  };
  const bar = (mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,long:number) =>
    loft(mat, [[z-long/2,x,y,w/2,h/2],[z+long/2,x,y,w/2,h/2]],.2);
  const sign = (x:number,z0:number,z1:number,y0:number,y1:number,w:number,tile:number) => {
    if(decal.map) quad(decal,[x-w,y0,z0],[x+w,y0,z0],[x+w,y1,z1],[x-w,y1,z1],tile);
  };

  // Carbon tub, articulated nose and faceted canopy.
  loft(carbon,[[-2.85,0,-.1,.075,.05],[-1.32,0,-.12,.49,.24],[.22,0,-.14,.82,.35],
    [1.78,0,-.14,.78,.43],[2.34,0,-.09,.42,.29]],.48,alloy);
  loft(shell,[[-2.9,0,-.05,.05,.035],[-2.1,0,.04,.32,.13],[-1.22,0,.09,.54,.20],
    [.1,0,.12,.70,.28],[1.73,0,.03,.65,.28],[2.25,0,-.03,.44,.18]],.40,band);
  loft(black,[[-1.99,0,.16,.14,.045],[-.73,0,.29,.48,.19],[.02,0,.34,.54,.26],[.91,0,.30,.48,.19]]);
  loft(glass,[[-1.91,0,.208,.105,.022],[-.76,0,.358,.41,.22],[-.05,0,.438,.49,.295],
    [.41,0,.44,.475,.247],[.86,0,.37,.42,.154]],.53,glass,reflection);
  loft(shell,[[.49,0,.43,.515,.24],[.72,0,.46,.54,.245],[1.78,0,.29,.63,.13],[2.16,0,.19,.51,.075]],.22);
  loft(carbon,[[.74,0,.626,.41,.09],[1.76,0,.375,.434,.062]],.095,black,steel);
  sign(0,.79,1.70,.706,.458,.36,0);
  for (let i=0;i<4;i++) {
    const z=1.83+i*.092;
    bar(i===0?neon:black,0,.413-i*.038,z,.65-i*.055,.032,.051);
  }

  // A pair of recessed, stepped exhaust bells with illuminated injector vanes.
  function jet(x:number,y:number) {
    const segments = [12,8,10,16,6][index] ?? 12;
    const profile: [number,number,THREE.Material][] = [
      [2.07,.425,carbon],[2.30,.43,alloy],[2.34,.417,steel],[2.37,.408,black],
      [2.41,.394,neon],[2.46,.394,black],[2.56,.395,alloy],[2.66,.37,steel],
      [2.69,.355,carbon],[2.71,.305,neon],[2.70,.271,black],[2.59,.25,neon],[2.62,.20,core],[2.62,0,core],
    ];
    const p=(r:number,i:number,z:number):Point=>[x+r*Math.cos((i+.5)*Math.PI*2/segments),y+r*.89*Math.sin((i+.5)*Math.PI*2/segments),z];
    for(let i=0;i<segments;i++) {
      for(let j=1;j<profile.length;j++) {
        const [z0,r0]=profile[j-1], [z,r,mat]=profile[j];
        quad(j===6 && i%2 ? carbon : mat,p(r0,i,z0),p(r0,i+1,z0),p(r,i+1,z),p(r,i,z));
      }
      quad(black,p(.31,i,2.714),p(.352,i,2.714),p(.352,i+.1,2.714),p(.31,i+.1,2.714));
    }
    exhaust.push(new THREE.Vector3(x,y,2.72));
  }

  for (const s of [-1,1]) {
    const x=s*span;
    // Delta spar, nested double wing and luminous inset edge.
    loft(black,[[-1.41,.4*s,0,.048,.04],[.21,.89*s,-.10,.78,.13],[1.6,1.15*s,-.16,.91,.11],
      [2.15,1.72*s,-.18,.46,.04]]);
    loft(shell,[[-1.21,.45*s,.03,.05,.06],[.32,.95*s,.015,.76,.11],
      [1.65,1.58*s,-.025,.52,.078],[2.36+sweep,2.01*s,-.09,.16,.04]],.27,shell,band);
    loft(neon,[[.49,1.76*s,-.024,.04,.025],[1.72,2.1*s,-.059,.026,.029],[2.3+sweep,2.16*s,-.09,.01,.014]]);
    loft(fascia,[[.5,1.68*s,-.02,.04,.05],[1.7,1.94*s,.018,.097,.084],[2.22+sweep,2.06*s,.07,.064,.08]]);
    // Pontoons taper into separate forward spears.
    const tip=-2.25+index*.16;
    loft(carbon,[[tip,.72*x,-.105,.045,.06],[-.68,.90*x,-.07,.336,.229],[.82,x,-.04,.482,.365],
      [1.94,x,-.04,.515,.429],[2.32,x,-.04,.435,.37]],.39,alloy);
    loft(shell,[[tip-.06,.72*x,-.027,.034,.022],[-.78,.91*x,.092,.32,.16],
      [.21,x,.13,.442,.211],[1.28,x,.157,.51,.266],[2.22,x,.097,.483,.261]],.24,shell,band);
    loft(band,[[tip,.72*x,.001,.02,.012],[-.78,.91*x,.25,.082,.016],[.17,x,.335,.09,.019]],.12);
    loft(neon,[[tip,.72*x,-.077,.052,.019],[-.68,.91*x,-.013,.345,.023],
      [.62,x,-.017,.471,.019],[1.86,x,-.044,.523,.024]]);
    loft(steel,[[.09,.561*s,.061,.071,.05],[1.42,.655*s,.17,.095,.116],[2.24,.66*s,.048,.04,.051]]);
    // Carbon heat exchangers and contrasting painted number panel.
    loft(black,[[.11,x,.336,.31,.022],[.88,x,.39,.335,.031]],.16);
    for(let i=0;i<6;i++) {
      bar(i===5?neon:alloy,x,.367+.011*i,.195+.11*i,.481,.046,.071);
    }
    loft(band,[[.94,x,.386,.37,.07],[1.35,x,.426,.39,.064],[2.25,x,.33,.414,.065]],.13,
      index===0 || index===4 ? carbon : band,fascia);
    sign(x,1.423,2.148,.487,.408,.306,1);
    for (let i=0;i<3;i++) {
      bar(i===1?neon:black,x+.375*s,.22-i*.071,2.25,.111,.027,.095);
      bar(i===2?neon:alloy,.29*s,-.007-i*.087,2.312,.19,.041,.106);
    }
    // Swept canted stabilizers. Different rear profiles and tips for each airframe.
    const fx=x+.382*s, rake=index===1?.34:index===4?.45:.26;
    const finStart=.47+sweep, finEnd=2.23+sweep;
    const finPoint=(t:number,h:number):Point=>[fx+s*(rake*h+.098*t),.2+h*fin,finStart+t*(finEnd-finStart)];
    const finShell=(mat:THREE.Material,h0:number,h1:number,a:number,b:number,c:number,d:number) => {
      const offset=(p:Point,n:number):Point=>[p[0]+n,p[1],p[2]];
      const corners=[finPoint(a,h0),finPoint(b,h0),finPoint(c,h1),finPoint(d,h1)];
      const left=corners.map(p=>offset(p,-.042)),right=corners.map(p=>offset(p,.042));
      for(const face of [left,right]) quad(mat,face[0],face[1],face[2],face[3]);
      for(let i=0;i<4;i++) {
        const j=(i+1)%4;
        quad(i===1?neon:mat,left[i],left[j],right[j],right[i]);
      }
    };
    const lean=index===3?.41:.64;
    finShell(shell,0,.52,0,.72, .892,lean*.65);
    finShell(band,.52,.71,lean*.65,.892,.96,lean*.8875);
    finShell(neon,.71,.74,lean*.8875,.96,.976,lean*.925);
    finShell(fascia,.74,.80,lean*.925,.976,1,lean);
    if (index===1 || index===3) {
      loft(shell,[[1.31,1.88*s,.01,.075,.06],[2.01,2.02*s,.165,.066,.185],[2.48,2.1*s,.26,.035,.095]],.3,neon);
    }
    // Outboard canards change the planform as well as the livery.
    if(index===2) {
      loft(shell,[[-1.18,.89*s,.03,.045,.031],[-.42,1.37*s,.05,.56,.047],[-.18,1.70*s,.12,.27,.033]],.32,band);
      bar(neon,1.88*s,.119,-.297,.093,.038,.227);
    } else if(index===4) {
      loft(carbon,[[-1.71,1.68*s,-.136,.012,.015],[-.07,1.416*s,-.037,.249,.082],[.72,1.372*s,.04,.196,.087]],.23,band,fascia);
      loft(neon,[[-1.72,1.68*s,-.125,.014,.012],[-.04,1.657*s,-.02,.018,.025]]);
    } else if(index===1) {
      loft(shell,[[-.8,1.03*s,-.037,.108,.08],[-.16,1.35*s,-.03,.324,.173],[.96,1.59*s,-.02,.203,.104]],.35,shell,band);
      for(let j=0;j<3;j++) bar(black,1.473*s,.153-j*.01,-.089+j*.146,.285,.027,.067);
    }
    loft(band,[[1.33,x,-.312,.116,.091],[2.15,x,-.449,.095,.103],[2.46,x,-.51,.06,.06]]);
    bar(neon,x,-.52,2.437,.081,.034,.064);
    jet(x,-.043);
  }
  // Rear diffuser and central running lights.
  for (let i=-2;i<=2;i++) {
    bar(carbon,.135*i,-.37,2.17,.066,.29,.44);
  }
  bar(black,0,.138,2.283,.91,.17,.179);
  bar(signal,0,.16,2.381,.79,.044,.023);
  bar(core,0,.162,2.395,.286,.014,.012);
  for(const [material,{vertices,uv}] of buckets) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
    if(uv.length) geometry.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
    geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,material);
    mesh.receiveShadow=true;
    mesh.castShadow=material instanceof THREE.MeshStandardMaterial;
    ship.add(mesh);
  }
  const tint=new THREE.Color(light);
  ship.userData.pulse=(seconds:number) => {
    neon.color.copy(tint).lerp(core.color,.09+.085*Math.sin(19*seconds+index)+.04*Math.sin(43*seconds));
  };
  return ship;
}
