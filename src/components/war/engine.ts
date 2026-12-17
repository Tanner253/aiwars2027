import * as T from "three";
import { buildCity } from "./city";
import { buildShip } from "./ships";
import { highway } from "./guideway";

const colors=[0x00ffc8,0xff4415,0xffb300,0x168aff,0xff2381];
const tau=Math.PI*2;
const {sin,cos}=Math;

function softLight() {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=128;
  const c=canvas.getContext("2d")!;
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,"#ffffffff");g.addColorStop(.13,"#ffffffbf");
  g.addColorStop(.36,"#ffffff59");g.addColorStop(.73,"#ffffff0b");g.addColorStop(1,"#ffffff00");
  c.fillStyle=g;c.fillRect(0,0,128,128);
  return new T.CanvasTexture(canvas);
}

function light(parent:T.Object3D,map:T.Texture,color:number,width:number,height:number,alpha:number) {
  const sprite=new T.Sprite(new T.SpriteMaterial({map,color,opacity:alpha,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  sprite.scale.set(width,height,1);
  parent.add(sprite);
  return sprite;
}

function machine(index:number,flare:T.Texture) {
  const hull=buildShip(index);
  const plumes:T.Group[]=[];
  const color=colors[index];
  for(const socket of hull.userData.exhaust as T.Vector3[]){
    const glow=light(hull,flare,color,2.96,2.96,.87);
    glow.position.copy(socket);glow.position.z+=.13;
    const lens=light(hull,flare,0xffffff,3.6,.109,.91);
    lens.position.copy(glow.position);
    const jet=new T.Group();
    jet.position.copy(socket);
    hull.add(jet);
    // A hot central plume and a translucent shell. Fade down the length
    // of the exhaust instead of drawing a solid tube of constant brightness.
    for(const inner of [true,false]){
      const len=inner?3:6.2;
      const geo=new T.CylinderGeometry(.01,inner?.22:.37,len,12,1,true);
      geo.translate(0,len/2,0);
      geo.rotateX(Math.PI/2);
      const plume=new T.Mesh(geo,new T.ShaderMaterial({
        transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
        uniforms:{flame:{value:new T.Color(inner?0xffffff:color)},intensity:{value:inner?.53:.63}},
        vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform vec3 flame;uniform float intensity;varying vec2 v;
          void main(){gl_FragColor=vec4(flame,pow(1.-v.y,1.5)*intensity);
          #include <colorspace_fragment>
          }`
      }));
      jet.add(plume);
    }
    plumes.push(jet);
  }
  const shadow=new T.Mesh(new T.PlaneGeometry(8.8,11),new T.MeshBasicMaterial({color:0x000008,map:flare,transparent:true,opacity:.98,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;
  const sheen=new T.Mesh(new T.PlaneGeometry(7,10),new T.MeshBasicMaterial({color,map:flare,transparent:true,opacity:.52,depthWrite:false,blending:T.AdditiveBlending}));
  sheen.rotation.x=-Math.PI/2;
  function move(t:number,x:number,y:number,z:number,turn:number,bank:number,boost:number){
    hull.position.set(x,y,z);hull.rotation.set(.019*cos(4*t+index),turn,bank,"YXZ");
    hull.userData.pulse(t);
    shadow.position.set(x,.025,z);sheen.position.set(x,.04,z+3.5);
    plumes.forEach((g,i)=>g.scale.z=.92+.13*cos(44*t+i)+.08*sin(19*t+index)+boost);
  }
  return {hull,sheen,shadow,move};
}

export async function makeEngine(canvas:HTMLCanvasElement,film=false){
  const texture=await new T.TextureLoader().loadAsync("/dusk.webp");
  texture.colorSpace=T.SRGBColorSpace;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance",preserveDrawingBuffer:film});
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(55,16/9,.16,560);
  scene.background=new T.Color("#ec7696");
  scene.fog=new T.FogExp2("#695293",.0071);
  const sky=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({fog:false,map:texture}));
  sky.position.z=-330;
  scene.add(sky);
  const fill=new T.HemisphereLight(0xffefff,0x6677e4,2.05);
  const sun=new T.DirectionalLight(0xffc997,3.15);sun.position.set(-3,5,-7);
  const bounce=new T.DirectionalLight(0x9dbfff,2.12);bounce.position.set(3,2,4);
  scene.add(fill,sun,bounce);
  const road=highway(film);
  scene.add(road.ground);
  const city=buildCity();city.add(road.section);
  const sections=[city,city.clone(),city.clone()];
  scene.add(...sections);
  const flare=softLight();
  const fleet=colors.map((_,i)=>machine(i,flare));
  fleet.forEach(f=>scene.add(f.hull,f.shadow,f.sheen));
  const gate=new T.Group();
  const hoop=new T.Mesh(new T.TorusGeometry(2.48,.093,8,56),new T.MeshBasicMaterial({color:0xfff942}));
  const ring=new T.Mesh(new T.TorusGeometry(2.65,.17,8,56,Math.PI*.2),new T.MeshBasicMaterial({color:0xff8622}));
  gate.add(hoop);
  for(let i=0;i<6;i++){
    const part=ring.clone();part.rotation.z=i*tau/6;
    gate.add(part);
    const halo=light(gate,flare,0xffb606,2.8,3,.68);
    halo.position.set(2.48*cos(part.rotation.z),2.48*sin(part.rotation.z),0);
  }
  const gates=[gate,gate.clone(),gate.clone(),gate.clone()];
  scene.add(...gates);
  const skyglow=light(scene,flare,0xff6529,58,25,.36);
  skyglow.position.set(0,2,-66);
  const speed=new T.Group();
  for(let i=0;i<27;i++){
    const m=new T.Mesh(new T.BoxGeometry(.015,.016,1+3*(i%5)/4),new T.MeshBasicMaterial({color:i%3?0xffdaca:0x66dcff,transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending}));
    m.position.set(sin(i*3.7)*12,1+(i%7)*.78,0);
    speed.add(m);
  }
  scene.add(speed);
  function size(width:number,height:number,ratio=1){
    renderer.setPixelRatio(ratio);
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
  }
  function project(t:number,travel:number,center:number,fov:number,roll:number,pitch:number,yaw:number){
    const slope=2*Math.tan(fov*Math.PI/360);
    const targetHeight=340*slope;
    const skyH=targetHeight*Math.max(.775,camera.aspect/2.4*(1.12+Math.abs(center-.5)*2));
    sky.scale.set(skyH*2.40,skyH,1);
    sky.position.y=skyH*.323;
    camera.rotation.set(pitch,yaw,roll,"YXZ");
    camera.fov=fov;
    // Off-axis composition leaves room for the arcade title and controls.
    camera.setViewOffset(camera.aspect*1000,1000,(.5-center)*camera.aspect*1000,0,camera.aspect*1000,1000);
    // Wrap behind the near plane, where a cut can never be seen.
    sections.forEach((s,i)=>s.position.z=(travel+216)%240+24-i*240);
    road.advance(travel);
    speed.children.forEach((piece,i)=>piece.position.z=11-(i*23.17+3000-((travel*1.5)%60))%60);
    renderer.render(scene,camera);
  }
  function intro(t:number,selected:number,center=.689){
    const phase=t*tau/12;
    // Five fixed racing lines, with periodic overtakes. All timing, including
    // the camera, closes after two lengths of the city in the opening film.
    const drift=1.11*sin(phase*2);
    const focalX=drift+.57*sin(phase*3);
    const chase=sin(phase-.9);
    gates.forEach(g=>g.visible=false);
    camera.position.set(focalX+2.2*cos(phase)+.77*sin(phase*3),2.89+.54*sin(phase*2-.1),8.2+1.09*chase);
    const yaw=Math.atan2(camera.position.x-focalX,camera.position.z+2.55);
    const height=camera.position.y;
    const pitch=-Math.atan2(height-1.12,camera.position.z)+.038;
    for(let n=0;n<5;n++){
      const i=(n+selected)%5;
      const lane=[0,-4.4,4.4,-7.7,7.7][n];
      const z=n===0 ? 0 : -[0,11,12,18,22][n]+[0,8,9,11,12][n]*sin(phase*2+n*1.84);
      const x=n===0 ? focalX : lane+.94*sin(phase*2+n*2.1);
      fleet[i].move(t,x,1.15+.09*sin(phase*6+n*2),z,.047*cos(phase*2+n),-.12*cos(phase*2+n),0);
    }
    project(t,t*40,center,54+3*sin(phase*2),.068*cos(phase*2+.6),pitch,yaw);
  }
  function race(t:number,selected:number,x:number,bank:number,flash:number,gateX:(i:number)=>number){
    const narrow=camera.aspect<.92;
    camera.position.set(x*.86,4.35,narrow?13.8:9);
    const k=Math.floor(t);
    gates.forEach((g,i)=>{
      g.visible=k+i<24;
      g.position.set(gateX(k+i),1.4,-(k+1+i-t)*48);
      g.rotation.z=1.8*t+i;
    });
    for (let i=0;i<5;i++) {
      if(i===selected)fleet[i].move(t,x,1.11+.09*sin(t*5),0,-bank*.15,-bank*.37,flash*1.7);
      else fleet[i].move(t,(i%2?1:-1)*(6+i*.56),1+.11*sin(t+i),-44-i*24+sin(t*.7+i)*23,0,0,0);
    }
    project(t,t*48,.5,(narrow?70:57)+flash*6,bank*.042,-.18,-x*.012);
  }
  function dispose(){
    const resources=new Set<{dispose():void}>();
    scene.traverse(obj=>{
      if(obj instanceof T.InstancedMesh)resources.add(obj);
      if(obj instanceof T.Mesh || obj instanceof T.Sprite){
        if(obj.geometry)resources.add(obj.geometry);
        for(const mat of [obj.material].flat()){
          resources.add(mat);if(mat.map)resources.add(mat.map);
        }
      }
    });
    resources.forEach(r=>r.dispose());
    road.ground.getRenderTarget().dispose();
    renderer.dispose();
  }
  return {size,intro,race,dispose};
}
