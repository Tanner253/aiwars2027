import {
  BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, Color,
  ExtrudeGeometry, Group, InstancedMesh, LatheGeometry, LinearFilter,
  Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, Scene, ShaderMaterial, Shape,
  SRGBColorSpace, Vector2, WebGLRenderer, type Material
} from "three";
import { emblems } from "../emblems";

export type Design = { name: string; ticker: string; code: string; color: string };
const tau = 2 * Math.PI;

// The bright bars are reflections of strip lights. They move in view space
// across the machined ridges as the coin rotates, without an external HDR file.
const vertexShader = `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  void main() {
    vec4 p = vec4(position, 1.);
    vec3 n = normal;
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
      n = mat3(instanceMatrix) * n;
    #endif
    vNormal = normalize(normalMatrix * n);
    vPos = p.xyz;
    vView = (modelViewMatrix * p).xyz;
    gl_Position = projectionMatrix * vec4(vView, 1.);
  }`;
const fragmentShader = `
  uniform vec3 tint;
  uniform float lightAngle;
  uniform float polish;
  uniform float glow;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  float strip(float v, float width) {
    return 1. - smoothstep(.0,width,abs(v));
  }
  void main(){
    vec3 v = normalize(-vView);
    vec3 n = normalize(vNormal);
    vec3 r = reflect(-v,n);
    float fresnel = pow(1.-max(0.,dot(n,v)), 3.);
    float u = r.x*.72+r.y*.67+r.z*.18;
    float band = u+.22*sin(lightAngle);
    float key = 1.9*strip(band-.55,.31)+.92*strip(band+.45,.18)+.42*strip(band-.91,.08);
    float soft = .19 + .45*max(0.,dot(n,normalize(vec3(.44,.83,.2)))) + .18*abs(n.x);
    float grain = sin(length(vPos.xy)*820.)*.018;
    vec3 surface = tint * (soft + key * polish + grain);
    surface += vec3(1.,.96,.85) * polish * (.6*strip(band-.63,.035)+.18*strip(band+.49,.03));
    surface += vec3(1.,.29,.057)*pow(max(0.,-r.y),4.)*.36*polish;
    surface += (vec3(.65,.31,.12)+tint*.35)*fresnel*.65;
    surface += tint * glow;
    gl_FragColor = vec4(surface,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function finish(color: string, shine: number, glow: number, light: {value: number}) {
  return new ShaderMaterial({
    vertexShader, fragmentShader,
    uniforms: { tint: { value: new Color(color) }, lightAngle: light, polish: { value: shine }, glow: { value: glow } }
  });
}

// A lathed profile gives the rim a shoulder, a recessed face, and a real edge.
function turning(points: number[][]) {
  const geom = new LatheGeometry(points.map(([r,z]) => new Vector2(r,z)), 144);
  geom.rotateX(Math.PI/2);
  return geom;
}
function mark(points: number[][]) {
  const shape = new Shape(points.map(([x,y]) => new Vector2((x-29)*.0164,(21.5-y)*.0164)));
  return new ExtrudeGeometry(shape,{depth:.045, bevelEnabled:true, bevelSegments:3, bevelThickness:.011, bevelSize:.012, curveSegments:4});
}
function ribbing(count: number, radius: number, dims: number[], z: number, mat: Material) {
  const geo = new BoxGeometry(...dims);
  const ribs = new InstancedMesh(geo,mat,count);
  const tmp = new Object3D();
  for(let i=0;i<count;i++){
    const a = i*tau/count;
    tmp.position.set(Math.cos(a)*radius, Math.sin(a)*radius,z);
    tmp.rotation.z = a;
    tmp.updateMatrix();
    ribs.setMatrixAt(i,tmp.matrix);
  }
  return ribs;
}

function facePlate() {
  const canvas = document.createElement("canvas");
  canvas.width=canvas.height=1024;
  const ctx = canvas.getContext("2d")!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  const mesh = new Mesh(new CircleGeometry(.96,144),new MeshBasicMaterial({
    map:texture,transparent:true,depthWrite:false,alphaTest:.02
  }));
  mesh.position.z = .141;

  function lettering(text: string, bottom=false) {
    const spacing = Math.min(.176, 2.38/text.length);
    ctx.font = "bold 65px Arial";
    [...text].forEach((letter,i)=>{
      ctx.save();
      ctx.rotate((bottom ? -1:1) * (i-(text.length-1)*.5)*spacing);
      ctx.fillText(letter,0,bottom ? 422 : -421);
      ctx.restore();
    });
  }
  function refresh(d: Design, rear: boolean){
    ctx.setTransform(1,0,0,1,512,512);
    ctx.clearRect(-512,-512,1024,1024);
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillStyle = "#f5e8d7";
    lettering(rear ? "ON SOLANA" : d.name.toUpperCase());
    lettering(rear ? "$"+d.ticker : "2 0 2 7",true);
    ctx.fillStyle=d.color;
    for(const side of [-1,1]) {
      for(let i=-2;i<=2;i++){
        ctx.save();
        ctx.rotate(i*.108);
        ctx.translate(422*side,0);
        ctx.rotate(Math.PI/4);
        ctx.fillRect(-9,-9,18,18);
        ctx.restore();
      }
    }
    if (!rear && emblems[d.code]) {
      // Paint the beveled underlay first, then a bright enamel insert.
      for (const depth of [9, 0]) {
        for (const {path,rotation=0,stroke,color} of emblems[d.code]) {
          ctx.save();
          ctx.translate(0,depth);
          ctx.scale(14,14);
          ctx.rotate(rotation*Math.PI/180);
          ctx.translate(-16,-16);
          ctx.fillStyle=ctx.strokeStyle=depth ? "#101012" : color || d.color;
          ctx.shadowColor=color || d.color;
          ctx.shadowBlur=depth ? 0 : 16;
          const piece=new Path2D(path);
          if (stroke) { ctx.lineWidth=stroke; ctx.stroke(piece); }
          else ctx.fill(piece);
          ctx.restore();
        }
      }
    } else if (rear || d.code!=="AW") {
      ctx.save();
      ctx.transform(1,0,-.13,1,0,0);
      ctx.shadowBlur=28; ctx.shadowColor = d.color;
      ctx.font = '400 244px Anton, Impact, sans-serif';
      ctx.fillText(rear ? "27" : d.code,0,12,558);
      ctx.restore();
    }
    texture.needsUpdate=true;
  }
  return {mesh,refresh,texture};
}

export function createCoin(canvas: HTMLCanvasElement, design: Design) {
  const renderer = new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});
  renderer.setClearColor(0,0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(31,1,.1,20);
  camera.position.z=4.65;
  const root = new Group();
  scene.add(root);
  const light = {value:0};
  const dark = finish("#25252b",.075,.18,light);
  const gunmetal = finish("#4b4644",.46,.1,light);
  const alloy = finish("#dfb183",.95,.06,light);
  const edge = finish("#ffd4a0",1.15,.04,light);
  const accent = finish(design.color,.36,.7,light);
  const body = new Mesh(turning([[.001,-.107],[.94,-.107],[.994,-.076],[.994,.076],[.94,.107],[.001,.107]]), gunmetal);
  root.add(body, ribbing(152,.997,[.023,.023,.144],0,alloy));
  const plates = [facePlate(),facePlate()];
  for (let i=0;i<2;i++) {
    const face = new Group();
    face.rotation.y=i*Math.PI;
    root.add(face);
    const add=(geo: BufferGeometry,material: Material)=>face.add(new Mesh(geo,material));
    add(turning([[1,.075],[.995,.101],[.971,.132],[.948,.141],[.926,.132],[.92,.113]]),alloy);
    add(turning([[.992,.103],[.973,.129],[.965,.133]]),edge);
    add(turning([[.932,.123],[.891,.128],[.705,.128],[.675,.115]]),gunmetal);
    add(turning([[.898,.128],[.89,.132],[.884,.128]]),dark);
    add(turning([[.722,.128],[.707,.142],[.69,.142],[.677,.112]]),alloy);
    add(turning([[.692,.115],[.666,.127],[.649,.129],[.641,.118]]),accent);
    add(turning([[.65,.115],[.61,.12],[.001,.12]]),dark);
    face.add(ribbing(96,.918,[.026,.012,.009],.135,edge),plates[i].mesh);
    // Concentric tooling around the central enamel insert.
    for(const r of [.587,.601,.618]) add(turning([[r+.006,.12],[r,.125],[r-.006,.12]]),gunmetal);
  }
  const logo = new Group();
  logo.position.z=.139;
  logo.add(new Mesh(mark([[0,38],[20,5],[29,5],[28,23],[39,5],[47,5],[27,38],[19,38],[20,20],[9,38]]),accent));
  logo.add(new Mesh(mark([[31,38],[51,5],[58,5],[38,38]]),accent));
  root.add(logo);

  let dead = false;
  function setDesign(next:Design) {
    design=next;
    const main = design.code==="AW";
    alloy.uniforms.tint.value.set(main ? "#e8a564" : "#b4bac7");
    edge.uniforms.tint.value.set(main ? "#ffd2a1" : "#edf3ff");
    accent.uniforms.tint.value.set(design.color);
    logo.visible=main;
    plates.forEach((plate,i)=>plate.refresh(design,i===1));
  }
  setDesign(design);
  function render(yaw:number,pitch:number,roll:number,t:number) {
    if(dead) return;
    root.rotation.set(pitch,yaw,roll,"YXZ");
    light.value=t;
    renderer.render(scene,camera);
  }
  function resize(){
    const size = Math.round(Math.min(1152, canvas.getBoundingClientRect().width*Math.min(2.5,Math.max(1.65,devicePixelRatio))));
    if (size && size!==canvas.width) renderer.setSize(size,size,false);
  }
  function dispose(){
    dead=true;
    root.traverse(child=>{
      if (child instanceof InstancedMesh) child.dispose();
      if (child instanceof Mesh) child.geometry.dispose();
    });
    for(const material of [dark,gunmetal,alloy,edge,accent]) material.dispose();
    plates.forEach(p=>{p.texture.dispose();p.mesh.material.dispose()});
    renderer.dispose();
  }
  resize();
  return { render, resize, setDesign, dispose };
}
