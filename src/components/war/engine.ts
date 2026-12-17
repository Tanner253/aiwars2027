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

// A signed-distance ring keeps the hot inner line, six rotating panels and
// their glow legible at a distance. Each gate takes one draw call.
function makeGate() {
  const uniforms={phase:{value:0},gain:{value:1}};
  const mesh=new T.Mesh(new T.PlaneGeometry(8,8),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`
      varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 p;
      uniform float phase;
      uniform float gain;
      void main(){
        float r=length(p);
        float w=max(fwidth(r)*.7,.012);
        float d=abs(r-2.39);
        float a=atan(p.y,p.x)+phase;
        float slice=abs(fract(a*.95493)-.5);
        float rim=1.-smoothstep(.11,.11+w,d);
        float face=1.-smoothstep(.025,.025+w,d);
        float pad=(1.-smoothstep(.13,.13+w,abs(r-2.68)))*(1.-smoothstep(.29,.32,slice));
        float edge=1.-smoothstep(.23,.23+w,d);
        float glow=exp(-d*3.2);
        float alpha=max(max(max(rim,pad),edge*.82),glow*.9);
        vec3 light=mix(vec3(.29,.058,.002),vec3(1.,.43,.003),pad);
        light=mix(light,vec3(1.,.89,.025),rim);
        light+=vec3(.42,.27,.002)*glow+vec3(.3,.68,.78)*face;
        gl_FragColor=vec4(light,gain*alpha);
        #include <colorspace_fragment>
      }`
  }));
  return mesh;
}

// All wake particles share a single draw. The first set skims the guardrails,
// the second bursts radially from the ship on a ring hit or a lost shield.
function wake() {
  const uniforms={
    travel:{value:0},heat:{value:0},impact:{value:0},loss:{value:0},pilot:{value:0},
  };
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
    vertexShader:`
      uniform float travel,heat,impact,loss,pilot;
      varying vec4 tint;
      varying float along;
      void main(){
        float id=float(gl_InstanceID);
        float a=fract(id*.618034);
        float b=fract(id*.414214+.3);
        float c=fract(id*.73205+.2);
        vec3 pos;
        along=uv.y;
        if(id<62.){
          float side=mod(id,2.)*2.-1.;
          float distanceZ=mod(id*23.47-travel,64.);
          pos=vec3(side*(8.85+2.4*b),.25+a*8.,13.-distanceZ);
          pos.y-=position.x*side*(.024+.045*heat);
          pos.z+=position.y*(1.8+4.*c+6.*heat);
          tint=vec4(mix(vec3(1.,.62,.4),vec3(.3,.87,1.),max(b,heat)),(.32+heat*.45)*(1.-smoothstep(22.,55.,distanceZ)));
        }else{
          float age=1.-impact;
          float angle=a*6.283185;
          vec2 n=vec2(cos(angle),sin(angle));
          float dist=1.25+age*(3.+7.*b);
          vec2 tail=n*(dist+position.y*(.25+.88*c))+vec2(n.y,-n.x)*position.x*(.016+b*.06);
          pos=vec3(pilot+tail.x,1.28+tail.y*.66,age*(.6+5.*c));
          tint=vec4(mix(vec3(1.,.74,.16),vec3(1.,.042,.19),loss),impact);
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }
    `,
    fragmentShader:`
      varying vec4 tint;
      varying float along;
      void main(){
        gl_FragColor=vec4(tint.rgb,tint.a*(1.-abs(along-.5)*1.8));
        #include <colorspace_fragment>
      }`
  }),132);
  mesh.frustumCulled=false;
  return {mesh,uniforms};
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
  road.bind(city);
  const sections=[city,city.clone(),city.clone()];
  scene.add(...sections);
  const flare=softLight();
  const fleet=colors.map((_,i)=>machine(i,flare));
  fleet.forEach(f=>scene.add(f.hull,f.shadow,f.sheen));
  const gates=Array.from({length:4},makeGate);
  const effects=wake();
  scene.add(...gates,effects.mesh);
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
    if(speed.visible)speed.children.forEach((piece,i)=>piece.position.z=11-(i*23.17+3000-((travel*1.5)%60))%60);
    renderer.render(scene,camera);
  }
  function intro(t:number,selected:number,center=.689){
    speed.visible=true;
    effects.mesh.visible=false;
    road.lane();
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
      fleet[i].hull.visible=fleet[i].shadow.visible=fleet[i].sheen.visible=true;
      const lane=[0,-4.4,4.4,-7.7,7.7][n];
      const z=n===0 ? 0 : -[0,11,12,18,22][n]+[0,8,9,11,12][n]*sin(phase*2+n*1.84);
      const x=n===0 ? focalX : lane+.94*sin(phase*2+n*2.1);
      fleet[i].move(t,x,1.15+.09*sin(phase*6+n*2),z,.047*cos(phase*2+n),-.12*cos(phase*2+n),0);
    }
    project(t,t*40,center,54+3*sin(phase*2),.068*cos(phase*2+.6),pitch,yaw);
  }
  function race(progress:number,selected:number,x:number,bank:number,flash:number,boost:number,damage:number,gateX:(i:number)=>number,reduce=false){
    // 64 m gates, from 89 m/s to 183 m/s. Everything in this scene is tied
    // to simulation distance, including the effects, so a pause freezes it.
    const narrow=Math.min(1,Math.max(0,(1.06-camera.aspect)*1.95));
    const k=Math.floor(progress),fraction=progress-k;
    const travel=progress*64;
    const t=progress*.67;
    const turn=reduce?0:(.119*sin(progress*.415)+.045*sin(progress*.82))*(1-.57*narrow);
    const pulse=Math.max(flash,damage);
    const kick=reduce?0:damage;
    const surge=reduce?0:boost;
    const thrust=reduce?0:flash;
    const fov=59+narrow*12+surge*6.8+thrust*2.6;
    const sway=kick*sin(progress*62);
    const yaw=-x*.011-turn*.1;
    const roll=reduce?0:bank*(.084-.035*narrow)-turn*.47+sway*.052;
    camera.position.set(x*.875+sway*.16,4.1+1.45*narrow-.34*surge+.13*kick*cos(progress*54),8.8+5.9*narrow+.23*surge);
    const nextX=gateX(k);
    road.lane(turn,surge,nextX,-(1-fraction)*64);
    speed.visible=false;
    effects.mesh.visible=!reduce;
    effects.uniforms.travel.value=travel*1.3%64;
    effects.uniforms.heat.value=surge;
    effects.uniforms.impact.value=pulse;
    effects.uniforms.loss.value=damage>flash?1:0;
    effects.uniforms.pilot.value=x;
    gates.forEach((g,i)=>{
      // Let a crossed ring travel behind the craft rather than vanishing
      // abruptly on contact. Misses still pass beside the craft.
      const index=k+i-1;
      const z=(fraction-i)*64;
      g.visible=index>=0&&z<6&&z>-161;
      if(!g.visible)return;
      g.position.set((i===1?nextX:gateX(index))+road.offset(z),1.57,z);
      g.material.uniforms.phase.value=reduce?0:(t*1.9+index)%tau;
      g.material.uniforms.gain.value=Math.min(1,(z+161)/108,1-z/6);
    });
    for (let i=0;i<5;i++) {
      const craft=fleet[i];
      // Keep rivals far down the outer lanes, clear of the scoring path.
      const rival=(i-selected+5)%5;
      craft.hull.visible=craft.shadow.visible=craft.sheen.visible=rival<=2;
      if(i===selected){
        const lean=reduce ? .18 : .44;
        craft.move(t,x,1.17+.05*sin(t*5),0,-bank*.16,-bank*lean+sway*.15,thrust*1.15+surge*1.8);
      }else if(rival<=2){
        const z=-77-rival*12+sin(t*.91+rival*4)*26;
        craft.move(t,(rival===1?1:-1)*8.17+road.offset(z),1+.11*sin(t+i),z,0,0,0);
      }
    }
    project(t,travel,.5,fov,roll,-.153+.025*narrow,yaw);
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
