import * as T from "three";
import { dimensions as D, gardenEnd, gardenWing, sculptureVoid, skyGallery, stairFoot, terrace } from "./dimensions";
import { glazing } from "./glazing";
import type { LightingMode } from "./lighting";

type Box = (x:number,y:number,z:number,w:number,h:number,d:number,color:string,solid?:boolean)=>
  T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
type Rail = (x1:number,z1:number,x2:number,z2:number,y:number)=>void;
const pale="#e5dfd2", stone="#ccc6b9", metal="#838d8e", deep="#3a5050";

export function buildContemporaryWing(
  scene:T.Scene, box:Box, rail:Rail, finishPromenade:(mesh:ReturnType<Box>)=>void,
) {
  const H=D.floorHeight, A=D.atriumHalf;
  const h=sculptureVoid;
  const x=(h.west+h.east)/2, z=(h.north+h.south)/2;
  const gallery=skyGallery, width=gallery.east-gallery.west, length=gallery.south-gallery.north;
  const middleZ=(gallery.south+gallery.north)/2;
  const window=glazing();
  window.uniforms.tint.value.set("#bdd1dd");

  // Cut a rectangular opening, leaving a continuous gallery on all four sides.
  const roomNorth=-D.galleryWidth*1.5, roomSouth=-D.galleryWidth*.5;
  function slab(left:number,right:number,north:number,south:number) {
    return box((left+right)/2,H-.2,(north+south)/2,right-left,.4,south-north,pale);
  }
  slab(A,h.west,roomNorth,roomSouth);
  slab(h.east,gallery.west,roomNorth,roomSouth);
  slab(h.west,h.east,roomNorth,h.north);
  slab(h.west,h.east,h.south,roomSouth);
  rail(h.west,h.north,h.east,h.north,H);
  rail(h.east,h.north,h.east,h.south,H);
  rail(h.east,h.south,h.west,h.south,H);
  rail(h.west,h.south,h.west,h.north,H);
  for(const side of [-1,1])
    box(x+side*5.8,H*1.52,z,.15,H*.88,.15,metal);

  const sculpture=new T.Group();
  sculpture.position.set(x,H*.94,z);
  const sculpturalMetal=new T.MeshStandardMaterial({color:"#bbc9c8",metalness:.54,roughness:.31});
  const shapeGlass=window.clone();
  const glassColors=["#85d6c1","#83a8d9","#ffb584"];
  for (let i=0;i<3;i++){
    const points=Array.from({length:72},(_,j)=>{
      const a=j/72*Math.PI*2;
      return new T.Vector3(Math.cos(a)*(3.55+i*.4),Math.sin(a)*(2.55+i*.16),Math.sin(a*2+i)*.97);
    });
    const track=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points,true),96,.12,8,true),sculpturalMetal);
    track.rotation.set(.37+i*.51,i*.78,.12+i*.31);
    track.castShadow=true;
    sculpture.add(track);
    const color=shapeGlass.clone();
    color.uniforms.tint.value.set(glassColors[i]);
    for(let j=0;j<4;j++){
      const pane=new T.Mesh(new T.CircleGeometry(1.11,6),color);
      const point=points[(j*17+i*7)%points.length];
      pane.position.copy(point).multiplyScalar(.73);
      pane.scale.set(1.2,1.9,1);
      pane.rotation.set(j*.77,i*.56,j*.42);
      track.add(pane);
    }
  }
  scene.add(sculpture);
  for(const side of [-1,1]){
    const tether=new T.Mesh(new T.CylinderGeometry(.028,.028,4.15,8),sculpturalMetal);
    tether.position.set(x+side*2.15,H*1.64,z);
    scene.add(tether);
  }

  // The glass promenade is a public connection through the east wing.
  finishPromenade(slab(gallery.west,gallery.east,gallery.north,gallery.south));

  for(const end of [gallery.north,gallery.south])
    box((gallery.west+gallery.east)/2,H+3.2,end,width,6.4,.24,pale,true);
  for(let p=gallery.north;p<gallery.south;p+=5){
    const panel=new T.Mesh(new T.PlaneGeometry(5,6.23),window);
    panel.position.set(gallery.east-.06,H+3.18,p+2.5);
    panel.rotation.y=-Math.PI/2;
    scene.add(panel);
    box(gallery.east,H+3.18,p,.13,6.36,.13,metal);
  }
  for(const y of [H+.13,H+1.18,H+6.27])
    box(gallery.east,y,middleZ,.20,.13,length,metal);
  for(const seat of [-18,-2,16]){
    box(gallery.east-1.62,H+.44,seat,.85,.19,2.6,deep,true);
    for(const offset of [-.96,.96])
      box(gallery.east-1.62,H+.18,seat+offset,.66,.36,.11,metal);
  }

  // A broad stair landing with a sculpture set behind the line of travel.
  box(0,H+.3,stairFoot+3.52,4,.60,1.3,pale,true);
  const landingArt=new T.Mesh(new T.TorusKnotGeometry(.65,.16,56,10),sculpturalMetal);
  landingArt.scale.set(1.55,.87,.67);
  landingArt.position.set(0,H+1.47,stairFoot+3.52);
  landingArt.rotation.y=.56;
  scene.add(landingArt);
  for(const side of [-1,1]){
    box(side*D.stairOffset,H-.018,D.atriumHalf-.68,D.stairWidth,.036,1.35,stone);
    box(side*D.stairOffset,H-.025,stairFoot+1.03,D.stairWidth,.05,1.7,stone);
  }

  // The north edge descends along a generous flight into the horizon terrace.
  const stepCount=12, tread=terrace.run/stepCount, rise=terrace.drop/stepCount;
  for(let i=0;i<stepCount;i++){
    const top=-rise*i;
    box(0,top-.25,gardenEnd-(i+.5)*tread,2*A,.5,tread+.007,pale);
    box(0,top-.026,gardenEnd-(i+.97)*tread,2*A,.055,.04,stone);
  }
  const lowerLength=gardenEnd-terrace.run-terrace.end;
  const terraceCenter=terrace.end+lowerLength/2;
  box(0,-terrace.drop-.23,terraceCenter,2*A,.46,lowerLength,pale);
  rail(-A+.3,terrace.end+.18,A-.3,terrace.end+.18,-terrace.drop);
  for(const side of [-1,1]){
    rail(side*(A-.3),terrace.end+.18,side*(A-.3),gardenEnd-terrace.run,-terrace.drop);
    for(let i=0;i<stepCount;i+=2){
      const zz=gardenEnd-i*tread;
      rail(side*(A-.3),zz-2*tread,side*(A-.3),zz,-i*rise);
    }
    const wingWidth=gardenWing.east-A, wingDepth=gardenWing.south-gardenWing.north;
    const walkZ=(gardenWing.south+gardenWing.north)/2;
    box(side*(A+wingWidth/2),-.23,walkZ,wingWidth,.46,wingDepth,pale);
    rail(side*A,gardenWing.north,side*gardenWing.east,gardenWing.north,0);
    rail(side*gardenWing.east,gardenWing.north,side*gardenWing.east,gardenWing.south,0);
  }
  // Compact transparent lanterns are placed off the walking line.
  const lanternGlow=new T.MeshBasicMaterial({color:"#ffe4ad",transparent:true,opacity:0,depthWrite:false});
  const lanterns=new T.Group();
  for(const side of [-1,1]){
    for(let p=-29;p>=terrace.end+2;p-=5){
      const y=-terrace.drop*Math.min(1,Math.max(0,(gardenEnd-p)/terrace.run));
      box(side*16.5,y+.16,p,.20,.32,.20,metal);
      const lens=new T.Mesh(new T.BoxGeometry(.155,.13,.155),lanternGlow);
      lens.position.set(side*16.5,y+.34,p);
      lanterns.add(lens);
    }
  }
  scene.add(lanterns);
  const refracted=new T.Mesh(
    new T.PlaneGeometry(14,3.6),
    new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{strength:{value:0},time:{value:0}},
      vertexShader:"varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:`varying vec2 p; uniform float strength,time;
        void main(){
          float v=p.y-.5-.13*sin(p.x*10.+time*.3);
          float edge=smoothstep(0.,.16,p.x)*(1.-smoothstep(.83,1.,p.x));
          vec3 color=.58+.42*cos(vec3(0.,2.1,4.2)+p.y*7.+p.x*4.);
          gl_FragColor=vec4(color,.52*edge*exp(-18.*v*v)*strength);
        }`,
    }),
  );
  refracted.rotation.set(-Math.PI/2,0,-.29);
  refracted.position.set(x+.8,.021,z+2.3);
  scene.add(refracted);
  return {
    sculpture, focus: new T.Vector3(x, H*.56,z),
    update(time:number, mode:LightingMode, brightness:number, sunset:number, night:number){
      sculpture.rotation.y=.15*Math.sin(time*.2);
      window.uniforms.tint.value.setRGB(.56-brightness*.17,.71-brightness*.23,.81-brightness*.22);
      refracted.material.uniforms.strength.value=sunset;
      refracted.material.uniforms.time.value=time;
      lanternGlow.opacity=night*.95;
      lanterns.visible=mode==="Night"||night>.01;
    },
  };
}
