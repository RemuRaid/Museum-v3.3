import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { dimensions as D, skyGallery } from "./dimensions";
import { glazing } from "./glazing";
import { surfaceTexture } from "./surfaceTextures";

export const architecture = {
  concrete: "#b4b8b6",
  plaster: "#eeeae2",
  floor: "#c7c9c5",
  frame: "#4f5859",
  oak: "#a37c57",
};

type Box = (x:number,y:number,z:number,w:number,h:number,d:number,color:string,solid?:boolean) =>
  T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
type Beam = (a:T.Vector3,b:T.Vector3,radius:number,color:string)=>unknown;
type Point = [number,number,number];

export function createArchitecture(scene:T.Scene, box:Box, beam:Beam) {
  const P=architecture, A=D.atriumHalf, H=D.floorHeight;
  const timberMap=surfaceTexture("wood");
  timberMap.repeat.set(1,1);
  const timber=new T.MeshStandardMaterial({
    color:P.oak,map:timberMap,bumpMap:timberMap,bumpScale:.031,roughness:.68,side:T.DoubleSide,
  });
  const diffuse=new T.MeshBasicMaterial({color:"#e0e9e9",side:T.DoubleSide});
  const skyGlass=glazing();
  const railingGlass=new T.MeshBasicMaterial({
    color:"#b7d5d7",transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide,
  });
  const roofPanes:T.BufferGeometry[]=[];
  const guards:T.BufferGeometry[]=[];
  const windowLight=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{strength:{value:0}},
    vertexShader:"varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec2 p;uniform float strength;
      void main(){
        float stripe=fract(p.y*12.0+p.x*1.7);
        float light=smoothstep(.08,.16,stripe)*(1.-smoothstep(.68,.77,stripe));
        float edge=smoothstep(.01,.15,p.x)*smoothstep(.01,.05,p.y)*(1.-smoothstep(.95,.99,p.y));
        gl_FragColor=vec4(1.,.92,.72,light*edge*strength);
      }`,
  });
  const vector=(p:Point)=>new T.Vector3(...p);

  function panel(points:[Point,Point,Point,Point], material:T.Material, scale=1) {
    const geom=new T.BufferGeometry();
    geom.setAttribute("position",new T.Float32BufferAttribute(points.flat(),3));
    geom.setAttribute("uv",new T.Float32BufferAttribute([0,0, scale,0, scale,scale, 0,scale],2));
    geom.setIndex([0,1,2,0,2,3]);
    geom.computeVertexNormals();
    if(material===skyGlass) roofPanes.push(geom);
    else if(material===railingGlass) guards.push(geom);
    else scene.add(new T.Mesh(geom,material));
  }

  function glassGuard(x1:number,z1:number,x2:number,z2:number,y:number,endY=y) {
    const subdivisions=Math.ceil(Math.hypot(x2-x1,z2-z1)/2.7);
    if(!subdivisions)return;
    for(let index=0;index<subdivisions;index++){
      const a=index/subdivisions,b=(index+1)/subdivisions;
      const ax=T.MathUtils.lerp(x1,x2,a), az=T.MathUtils.lerp(z1,z2,a), ay=T.MathUtils.lerp(y,endY,a);
      const bx=T.MathUtils.lerp(x1,x2,b), bz=T.MathUtils.lerp(z1,z2,b), by=T.MathUtils.lerp(y,endY,b);
      panel([[ax,ay+.12,az],[bx,by+.12,bz],[bx,by+1.04,bz],[ax,ay+1.04,az]],railingGlass);
      beam(vector([ax,ay+.10,az]),vector([bx,by+.10,bz]),.033,P.frame);
      beam(vector([ax,ay+1.08,az]),vector([bx,by+1.08,bz]),.046,P.frame);
      beam(vector([ax,ay+.13,az]),vector([ax,ay+1.045,az]),.025,P.frame);
    }
  }

  function buildAtrium() {
    // Two folded timber soffits converge on a narrow north-south roof light.
    const edges=[A-.45,15.7,10.25,5.25];
    const heights=[15.7,18.6,17.45,22.5];
    const south=23.6,north=-23.6;
    function roof(side:number,index:number,z:number):Point {
      return [side*edges[index],heights[index]+z*(index%2===0?.035:-.022),z];
    }
    for(const side of [-1,1]){
      for(let index=0;index<edges.length-1;index++){
        const corners:[Point,Point,Point,Point]=[
          roof(side,index,north),roof(side,index,south),roof(side,index+1,south),roof(side,index+1,north),
        ];
        panel(corners,timber,4.5);
        for(let z=north;z<=south;z+=.8){
          const a=roof(side,index,z),b=roof(side,index+1,z);
          a[1]-=.07;b[1]-=.07;
          beam(vector(a),vector(b),.036,P.frame);
        }
        beam(vector(corners[0]),vector(corners[1]),.083,P.frame);
      }
      for(let z=north;z<south-.1;z+=4.72){
        const end=Math.min(south,z+4.72), a=roof(side,0,z), b=roof(side,0,end);
        panel([[a[0],13.65,z],[b[0],13.65,end],b,a],skyGlass);
        beam(vector([a[0],13.65,z]),vector(a),.075,P.frame);
      }
      for(const z of [north,south]){
        for(let i=0;i<edges.length-1;i++){
          const a=roof(side,i,z), b=roof(side,i+1,z);
          panel([[a[0],13.65,z],[b[0],13.65,z],b,a],skyGlass);
          beam(vector(a),vector(b),.07,P.frame);
        }
      }
    }
    for(let z=north;z<south-.1;z+=2.36){
      const stop=Math.min(south,z+2.36);
      const a=roof(-1,3,z),b=roof(1,3,z);
      panel([a,b,roof(1,3,stop),roof(-1,3,stop)],skyGlass);
      beam(vector(a),vector(b),.095,P.frame);
    }
    for(const side of [-1,1]){
      beam(vector(roof(side,3,north)),vector(roof(side,3,south)),.125,P.frame);
      box(side*(A-.34),13.65,0,.48,.58,47.25,P.concrete);
      box(0,13.65,side*23.56,2*A,.58,.44,P.concrete);
    }
    for(let index=0;index<48;index++){
      const a=index*Math.PI/24,b=(index+1)*Math.PI/24,r=D.openingRadius;
      const x1=Math.cos(a)*r,z1=Math.sin(a)*r,x2=Math.cos(b)*r,z2=Math.sin(b)*r;
      glassGuard(x1,z1,x2,z2,H);
      beam(vector([x1,H-.45,z1]),vector([x2,H-.45,z2]),.10,P.frame);
    }
  }

  function luminousGallery(x1:number,x2:number,z:number,y:number,halfWidth:number) {
    // A shallow curved light well and dark reveals give each bay a visible ceiling section.
    const divisions=8;
    for(let i=0;i<divisions;i++){
      const a=i/divisions,b=(i+1)/divisions;
      const za=z+(a*2-1)*halfWidth,zb=z+(b*2-1)*halfWidth;
      const ya=y+Math.sin(a*Math.PI)*.46,yb=y+Math.sin(b*Math.PI)*.46;
      panel([[x1,ya,za],[x2,ya,za],[x2,yb,zb],[x1,yb,zb]],diffuse);
    }
    for(let x=x1;x<=x2+.001;x+=2.35){
      for(let i=0;i<divisions;i++){
        const a=i/divisions,b=(i+1)/divisions;
        beam(vector([x,y+Math.sin(a*Math.PI)*.46-.035,z+(a*2-1)*halfWidth]),
          vector([x,y+Math.sin(b*Math.PI)*.46-.035,z+(b*2-1)*halfWidth]),.031,P.frame);
      }
    }
  }

  function skyPromenade() {
    const {west,east,north,south}=skyGallery;
    const mid=(west+east)/2;
    const lightOnDeck=new T.Mesh(new T.PlaneGeometry(east-west-.16,south-north-.2),windowLight);
    lightOnDeck.rotation.x=-Math.PI/2;
    lightOnDeck.position.set(mid,H+.009,0);
    scene.add(lightOnDeck);
    for(const side of [-1,1]){
      box(mid+side*2.9,H+6.35,0,2.18,.26,south-north,P.concrete);
      box(mid+side*1.82,H+6.47,0,.11,.32,south-north,P.frame);
    }
    const span=1.8;
    for(let z=north;z<south;z+=5){
      const a=z,b=z+5;
      const left=mid-span,right=mid+span;
      const y=H+6.43,top=y+.56;
      panel([[left,y,a],[left,y,b],[mid,top,b],[mid,top,a]],skyGlass);
      panel([[mid,top,a],[mid,top,b],[right,y,b],[right,y,a]],skyGlass);
      beam(vector([left,y,a]),vector([mid,top,a]),.053,P.frame);
      beam(vector([mid,top,a]),vector([right,y,a]),.053,P.frame);
    }
    beam(vector([mid,H+6.99,north]),vector([mid,H+6.99,south]),.056,P.frame);
  }

  function setLight(tint:T.Color,night:number,sunset:number) {
    skyGlass.uniforms.tint.value.copy(tint);
    diffuse.color.setRGB(.76-.39*night+.095*sunset,.83-.43*night,.86-.40*night-.13*sunset);
    windowLight.uniforms.strength.value=(1-night)*(.19+.13*sunset);
  }
  function finish() {
    for(const [geometries,material] of [[roofPanes,skyGlass],[guards,railingGlass]] as const){
      const merged=mergeGeometries(geometries);
      scene.add(new T.Mesh(merged,material));
      for(const geometry of geometries)geometry.dispose();
    }
  }
  return { glassGuard, buildAtrium, luminousGallery, skyPromenade, setLight, finish };
}
