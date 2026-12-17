import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

// A planar reflection of the traffic and buildings, scattered in the direction
// of the road by a fine etched surface. All markings are in track coordinates.
const wet = {
  name:"Guideway",
  uniforms: {color:{value:null}, textureMatrix:{value:null},tDiffuse:{value:null},travel:{value:0}},
  vertexShader:`
    uniform mat4 textureMatrix;
    varying vec4 reflection;
    varying vec3 world;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      reflection=textureMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec4 reflection;
    varying vec3 world;
    uniform sampler2D tDiffuse;
    uniform float travel;
    float hash(vec2 p){
      vec3 q=fract(vec3(p.xyx)*.1031);
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float bar(float d,float w){
      float edge=max(fwidth(d)*.7,.004);
      return 1.-smoothstep(w-edge,w+edge,abs(d));
    }
    void main(){
      vec2 p=vec2(world.x,world.z-travel);
      float grain=hash(floor(p*vec2(17.,6.)));
      float scratches=hash(vec2(floor(p.x*90.),floor(p.y*.8)));
      float road=grain*.35+scratches*.65;
      vec2 uv=reflection.xy/reflection.w;
      uv.y+=.034*(road-.5);
      uv.x+=.005*(grain-.5);
      vec3 r=texture2D(tDiffuse,uv).rgb*.50;
      r+=texture2D(tDiffuse,uv+vec2(.001,.018)).rgb*.25;
      r+=texture2D(tDiffuse,uv-vec2(.001,.018)).rgb*.25;
      float x=abs(p.x), z=mod(p.y,12.);
      float fade=smoothstep(0.,105.,-world.z);
      vec3 base=vec3(.014,.014,.042)+road*.014+r*(.21+.25*road);
      vec3 orange=vec3(1.,.26,.07);
      vec3 side=world.x>0.?vec3(.07,.50,1.):vec3(1.,.035,.24);
      // A lane is 4m. Expansion joints intersect the lateral ceramic strips.
      float joint=min(abs(mod(p.x+2.,4.)-2.),abs(z-6.));
      base*=1.-.62*bar(joint,.035);
      base+=vec3(.21,.26,.42)*bar(abs(x-4.)-.1,.043)*step(z,4.);
      base+=vec3(.18,.13,.27)*bar(x,.05);
      base+=vec3(.3,.38,.54)*bar(x-8.3,.051);
      base+=side*.16*exp(-abs(x-9.2)*2.);
      base+=side*bar(x-8.67,.09);
      base+=side*bar(x-10.4,.13);
      base+=vec3(.74,.75,1.)*bar(x-9.52,.52)*step(.55,fract((p.y-x)*.50))*.55;
      base+=orange*exp(-x*x*.074)*.6*smoothstep(5.,60.,-world.z);
      base=mix(base,vec3(.36,.13,.27),fade*.85);
      gl_FragColor=vec4(base,1.);
      #include <colorspace_fragment>
    }`,
};

export function highway(highRes:boolean) {
  const ground=new Reflector(new T.PlaneGeometry(22,360),{
    textureWidth:highRes?960:480,textureHeight:highRes?540:270,shader:wet,multisample:0
  });
  ground.rotation.x=-Math.PI/2;
  ground.position.z=-150;
  const data=(ground.material as T.ShaderMaterial).uniforms;
  const section=new T.Group();
  const pieces:{transform:T.Matrix4;color:T.Color}[]=[];
  const stamp=(color:string,x:number,y:number,z:number,w:number,h:number,l:number,roll=0)=>{
    const m=new T.Matrix4().makeRotationZ(roll);
    m.scale(new T.Vector3(w,h,l));m.setPosition(x,y,z);
    pieces.push({transform:m,color:new T.Color(color)});
  };
  for(const dir of [-1,1]){
    const strip=dir===1 ? "#22d7ff" : "#ff266a",night="#15162a";
    stamp(night,dir*11,.3,-120,.52,.72,240);
    stamp(strip,dir*10.68,.62,-120,.24,.15,240);
    stamp("#ffeefa",dir*10.56,.64,-120,.04,.05,240);
    stamp("#353057",dir*10.92,.89,-120,.4,.095,240);
    for(let i=0;i<30;i++){
      const z=-4-i*8;
      stamp("#3a3559",dir*10.98,.5,z,.58,1.2,.32);
      stamp("#ffb363",dir*10.98,1.11,z,.32,.08,.2);
      stamp("#c3cbff",dir*10.67,.14,z,.1,.08,3.2);
      if(i%3===0) {
        stamp(night,dir*11.12,3.45,z,.2,6.9,.37);
        stamp(night,dir*10.07,7.24,z,2.6,.25,.45,-dir*.39);
        stamp("#fff5ec",dir*9.98,7.06,z,2.15,.077,.41,-dir*.39);
        stamp(strip,dir*10.98,4.35,z,.099,4.8,.28);
        stamp("#ff5777",dir*11.11,6.86,z,.22,.12,.42);
      }
    }
    for(const z of [-60,-180]){
      stamp(night,dir*11.4,3.7,z,1.08,7.4,2);
      stamp(night,dir*9.94,8.58,z,4.9,1.1,2,-dir*.8);
      stamp(strip,dir*9.94,8.58,z+1.01,4.2,.36,.04,-dir*.8);
      stamp(strip,dir*10.73,3.64,z,.34,6,1.3);
      for(let j=0;j<6;j++) stamp("#f9ea58",dir*11.39,1.1+j*.9,z+1.07,.7,.39,.1);
    }
  }
  for(const z of [-60,-180]){
    stamp("#13152d",0,10.24,z,17.3,1.1,2.2);
    stamp("#f85aab",0,9.68,z,16,.125,.88);
    for(let x=-7;x<=7;x++){
      stamp("#4e4363",x,10.32,z,1,.68,2.42);
      stamp(x%2?"#fff5aa":"#ffbc4d",x,10.32,z+1.22,.74,.27,.13);
    }
  }
  const beams=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),pieces.length);
  pieces.forEach(({transform,color},i)=>{beams.setColorAt(i,color);beams.setMatrixAt(i,transform)});
  section.add(beams);
  return {ground,section,advance:(distance:number)=>{data.travel.value=distance}};
}
