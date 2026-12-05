import * as T from "three";
import { dimensions as D, roomPosition, gardenEnd, courtZ, southEnd, foyerEnd, stairTop } from "./dimensions";
import { museumVisit, type MuseumNote } from "./museumVisit";

type Box = (x:number,y:number,z:number,w:number,h:number,d:number,color:string,solid?:boolean)=>T.Mesh;
type Sign = (text:string,x:number,y:number,z:number,rotation?:number,width?:number)=>void;
export type Activity = {
  position:T.Vector3;
  prompt:()=>string;
  use:()=>MuseumNote|void;
  seat?:boolean;
};

export function buildActivities(scene:T.Scene, box:Box, sign:Sign, blocks:number[][]) {
  const active:Activity[]=[];
  const visit=museumVisit(), H=D.floorHeight, A=D.atriumHalf;
  const oak="#604330", stone="#ded0b4", green="#344e42", brass="#ae8a54";
  const deskZ=foyerEnd-6.2;
  const hosts:{x:number;y:number;z:number;facing:number;seated?:boolean}[]=[];
  const linen=document.createElement("canvas");
  linen.width=linen.height=64;
  const weave=linen.getContext("2d")!;
  weave.fillStyle="#718277";weave.fillRect(0,0,64,64);
  for(let i=0;i<64;i+=4){
    weave.fillStyle="#9da697";weave.fillRect(i,0,1,64);
    weave.fillStyle="#4f645a";weave.fillRect(0,i,64,1);
  }
  const fabricTexture=new T.CanvasTexture(linen);
  fabricTexture.colorSpace=T.SRGBColorSpace;
  fabricTexture.wrapS=fabricTexture.wrapT=T.RepeatWrapping;
  fabricTexture.repeat.set(5,2);
  const fabric=new T.MeshStandardMaterial({map:fabricTexture,bumpMap:fabricTexture,bumpScale:.009,roughness:.98});
  function note(room:string,title:string,label:string):MuseumNote { return {room,title,label}; }
  function action(x:number,y:number,z:number,prompt:string,use:Activity["use"],seat=false) {
    active.push({position:new T.Vector3(x,y,z),prompt:()=>prompt,use,seat});
  }
  function table(x:number,y:number,z:number,w=2.8,d=1.15){
    box(x,y+.89,z,w,.15,d,oak,true);
    for(const edge of [-1,1]){
      box(x+edge*(w/2-.17),y+.41,z,.16,.82,d*.8,oak,true);
    }
  }
  function bench(x:number,y:number,z:number,w=2.3){
    box(x,y+.42,z,w,.12,.69,oak,true);
    box(x,y+.51,z,w-.08,.094,.61,oak,true).material=fabric;
    for(const edge of [-1,1])box(x+edge*(w/2-.16),y+.19,z,.13,.38,.53,brass,true);
  }
  function booklet(x:number,y:number,z:number,color=green){
    box(x,y,z,.52,.065,.37,color);
    box(x,y+.004,z+.057,.47,.032,.31,"#e5d4a9");
    box(x,y+.043,z,.52,.018,.37,color);
  }

  const wings:T.Group[]=[];
  const blockers:number[][]=[];
  const doorMaterial=new T.MeshStandardMaterial({color:green,roughness:.67});
  const inset=new T.MeshStandardMaterial({color:"#546750",roughness:.73});
  const hardware=new T.MeshStandardMaterial({color:brass,metalness:.55,roughness:.4});
  for(const side of [-1,1]){
    const hinge=new T.Group(); hinge.position.set(side*1.5,0,southEnd);
    function part(x:number,y:number,z:number,w:number,h:number,d:number,material:T.Material) {
      const panel=new T.Mesh(new T.BoxGeometry(w,h,d),material);
      panel.position.set(x,y,z);panel.castShadow=true;hinge.add(panel);
    }
    part(-side*.75,1.17,0,1.5,2.34,.14,doorMaterial);
    for(const h of [.62,1.66])part(-side*.75,h,.077,1.23,.84,.036,inset);
    part(-side*1.33,1.17,.125,.07,.26,.09,hardware);
    wings.push(hinge);
    const collider=[side*1.5,side*1.5,southEnd,southEnd,0,2.34];
    blocks.push(collider);blockers.push(collider);
    scene.add(hinge);
  }
  let opening=false, progress=0;
  active.push({
    position:new T.Vector3(0,1.5,southEnd+.12),
    prompt:()=>opening?"":"Open Main Hall doors",
    use:()=>{opening=true;},
  });
  function animateDoors(dt:number){
    const next=opening?Math.min(1,progress+dt*1.45):0;
    const moved=next!==progress;
    progress=next;
    const angle=T.MathUtils.smoothstep(progress,0,1)*Math.PI*.49;
    for(let i=0;i<wings.length;i++){
      const side=i*2-1, hinge=wings[i], collider=blockers[i];
      hinge.rotation.y=-side*angle;
      const endX=side*(1.5-1.5*Math.cos(angle)), endZ=southEnd-1.5*Math.sin(angle);
      collider[0]=Math.min(hinge.position.x,endX)-.075;
      collider[1]=Math.max(hinge.position.x,endX)+.075;
      collider[2]=endZ-.075;
      collider[3]=southEnd+.075;
    }
    return moved;
  }
  animateDoors(0);

  function openJournal(){
    visit.record("journal","Visitor Journal");
    return visit.journal();
  }
  table(-4.4,0,deskZ,2.15,1.03);
  for(let i=0;i<4;i++)booklet(-4.4,.99+i*.069,deskZ);
  sign("Visitor journals",-4.4,.71,deskZ+.54,0,1.5);
  action(-4.4,1.13,deskZ+.18,"Take visitor journal",openJournal);

  // Information and route map sit off the main tree sightline.
  const infoX=-7.5, infoZ=18.8;
  table(infoX,0,infoZ,2.7,1.15);
  sign("Information & tours",infoX,1.05,infoZ+.6,0,2.5);
  const map=document.createElement("canvas");
  map.width=768;map.height=464;
  const ink=map.getContext("2d")!;
  ink.fillStyle="#eae0c9";ink.fillRect(0,0,768,464);
  ink.fillStyle="#314a40";ink.textAlign="center";ink.font="36px Georgia";
  ink.fillText("Museum floor guide",384,54);
  ink.font="24px Georgia";
  for(const [label,x,z,w,h] of [
    ["West galleries",175,231,207,105],["East galleries",593,231,207,105],
    ["Sculpture garden",384,119,255,65],["Tree atrium",384,231,170,105],
    ["Café",185,360,140,64],["Main hall",384,360,196,64],["Shop",583,360,140,64]
  ] as const){
    ink.strokeStyle="#7d8c70";ink.lineWidth=3;
    ink.strokeRect(x-w/2,z-h/2,w,h);ink.fillText(label,x,z+8);
  }
  ink.font="19px Georgia";ink.fillText("Upstairs: canopy balcony, Sculpture Hall overlook, Sky Gallery",384,435);
  const mapTexture=new T.CanvasTexture(map);mapTexture.colorSpace=T.SRGBColorSpace;
  const board=new T.Mesh(new T.PlaneGeometry(1.62,.98),new T.MeshBasicMaterial({map:mapTexture}));
  board.rotation.x=-Math.PI/2;
  board.position.set(infoX-.36,.973,infoZ);
  scene.add(board);
  hosts.push({x:infoX,y:0,z:infoZ-.98,facing:Math.PI});
  action(infoX,1.32,infoZ+.6,"Ask for directions",()=>{
    visit.record("directions","The guide marked the canopy balcony, the garden and a few places to rest.");
    return note("Information desk","Find your way","The garden is straight past the tree. Café Sol is in the west entrance wing, and the museum shop is opposite. Both stairs lead to the canopy walk. Take a journal here anytime.");
  });
  booklet(infoX+.8,1.01,infoZ+.17);
  action(infoX+.8,1.05,infoZ+.32,"Open visitor journal",openJournal);

  // Long, open-front rooms with clear circulation between the landing and the displays.
  const roomMid=stairTop+7.2;
  for(const side of [-1,1]){
    const x=side*(A-4.5), entry=roomMid-1.7;
    box(x,4.32,roomMid,9,.2,13.4,stone);
    // Open the ends onto the side aisles, which connect around the stairs.
    for(const z of [roomMid-6.7,roomMid+6.7]){
      box(side*(A-8.2),2.08,z,1.6,4.16,.24,stone,true);
      box(side*(A-2.15),2.08,z,4.3,4.16,.24,stone,true);
      box(side*(A-5.85),3.6,z,3.1,1.12,.24,oak,true);
    }
    sign(side<0?"Café Sol":"Museum Shop",side*(A-5.85),3.55,roomMid-6.84,Math.PI,2.65);
    box(side*(A-9),3.84,entry,.28,1.1,3.4,oak,true);
    sign(side<0?"Café Sol":"Museum Shop",side*(A-9.17),3.74,entry,(-side*Math.PI)/2,3);
    for(const z of [entry-1.75,entry+1.75])box(side*(A-9),1.75,z,.27,3.5,.28,brass,true);
    box(x,.024,roomMid,8.65,.045,12.9,side<0?"#b39a78":"#849787");
  }

  const caféX=-21.8,caféZ=roomMid-4.8;
  box(caféX,.53,caféZ,3.85,1.06,1.05,oak,true);
  box(caféX,1.08,caféZ,3.95,.13,1.16,stone);
  const pastryCase=new T.Mesh(new T.BoxGeometry(1.66,.52,.66),new T.MeshPhysicalMaterial({color:"#c5dfdf",transparent:true,opacity:.26,roughness:.15,depthWrite:false}));
  pastryCase.position.set(caféX-.72,1.39,caféZ);scene.add(pastryCase);
  for(let i=0;i<6;i++)box(caféX-1.33+i*.23,1.19,caféZ,.17,.12,.23,i%2?"#bc783e":"#dfa467");
  hosts.push({x:caféX+.95,y:0,z:caféZ-.82,facing:Math.PI});
  action(caféX,1.41,caféZ+.58,"Read café menu",()=>note("Café Sol","From the counter","Cloud-mint tea, warm pear tart, and honey cake. The trees beside the garden paths are the best place to hear the birds."));
  for(const dz of [-.6,2.6]){
    const z=roomMid+dz;
    table(-21.2,0,z,1.8,1.25);
    bench(-21.2,0,z+.98,1.8);
    bench(-21.2,0,z-.98,1.8);
    box(-21.2,1.02,z,.12,.18,.12,stone);
  }
  hosts.push({x:-21.6,y:0,z:roomMid+.38,facing:0,seated:true});
  const caféSeat = note("Café Sol","Window nook","Take a breath and listen for the birds from the garden.");
  action(-21.2,1.03,roomMid+2.6,"Sit at the café",()=>caféSeat,true);

  for(const dz of [-2.7,.25,3.2]){
    table(21.1,0,roomMid+dz,1.95,1.07);
    for(let k=0;k<4;k++)booklet(20.36+k*.45,.997,roomMid+dz,["#596d55","#a46450","#626f80"][k%3]);
  }
  for(let tier=0;tier<3;tier++){
    const y=.75+tier*.64;
    box(23.5,y,roomMid, .58,.13,9.6,oak,true);
    for(let k=0;k<12;k++)box(23.5,y+.24,roomMid-4.15+k*.71,.29,.35,.26,["#b68c63","#688572","#bd826b"][k%3]);
  }
  const souvenir=(title:string,description:string)=>()=>{
    if(visit.has("souvenir"))return note("Museum Shop","Your souvenir",visit.journal().label);
    visit.record("souvenir",description);
    return note("Museum Shop",title,description);
  };
  action(20.06,1.12,roomMid-2.7,"Take a Solar Vessel miniature",souvenir("Solar Vessel","Souvenir · A miniature Solar Vessel from the Egyptian Gallery."));
  action(20.06,1.12,roomMid+.25,"Take a Parallax postcard",souvenir("Parallax postcard","Souvenir · A Parallax postcard from Temporary Exhibits."));

  // Terrace sightings and the clue leading back to Special Exhibitions.
  bench(3,0,gardenEnd+2.5,2.4);
  const terraceX=-5;
  bench(terraceX,0,gardenEnd+2.8,2.6);
  for(const side of [-1,1])box(terraceX+side*1.4,1.4,gardenEnd+2.35,.15,2.8,.15,oak,true);
  box(terraceX,2.84,gardenEnd+2.6,3.3,.16,1.45,oak);
  sign("Café Sol terrace",terraceX,2.55,gardenEnd+3.36,0,2.2);
  action(terraceX,1,gardenEnd+2.8,"Sit above the clouds",()=>note("Café Sol terrace","A quiet seat","The overlook is open to the sound of wind and birds."),true);
  const poolSeatX=10.95;
  bench(poolSeatX,0,courtZ+5,1.9);
  action(poolSeatX,.8,courtZ+5,"Sit beside the reflecting pools",
    ()=>note("Sculpture Garden","A place in the sun","Watch the birds, the canopy reflected in the water, and the lanterns after dark."),true);
  booklet(3,.57,gardenEnd+2.46,"#8b734d");
  action(3,.89,gardenEnd+2.33,"Read the garden clue",()=>{
    visit.record("clue","Garden clue · Find the brass leaf at the far side of Special Exhibitions.");
    return note("Cloud terrace","A brass leaf","Past the upper west door to Special Exhibitions, find a small brass leaf along the southern wall.");
  });

  // Reading and activity tables use room-local coordinates beside existing displays.
  function station(index:number,depth:number,offset:number,prompt:string,use:Activity["use"]){
    const {side,y,z}=roomPosition(index);
    const x=side*(A+depth);
    const at=z+offset;
    table(x,y,at,2.24,.75);
    booklet(x,y+1.02,at);
    action(x,y+1.17,at,prompt,use);
    return {x,y,z:at};
  }
  station(5,11,-6.9,"Hear the curator’s story",()=>{
    visit.record("parallax","Curator story · Parallax looks different from either end of the gallery.");
    return note("Temporary Exhibits","The shifting room","Try walking past Parallax from both sides. Its tilted shapes look almost motionless from the front, then appear to slip past one another.");
  });
  hosts.push({x:35,y:0,z:12,facing:0});
  station(2,9,5.9,"Collect the restoration sketch",()=>{
    visit.record("sketch","A restoration sketch from the Painting Gallery, ready to take upstairs.");
    return note("Painting Gallery","A sketch for the conservator","Bring this sketch to the Conservation Studio upstairs in the east wing.");
  });
  station(6,26,7.2,"Examine the brass leaf",()=>{
    if(!visit.has("clue"))return note("Special Exhibitions","Unmarked brass","A little leaf worked into the edge of the display. There may be a clue in the garden.");
    visit.record("leaf","Discovery · Sketched the brass leaf hidden in Special Exhibitions.");
    return note("Special Exhibitions","The brass leaf","You found the leaf from the garden clue and added a sketch to your journal.");
  });
  let page=0;
  const folios=["I · Lines left in a riverbank, drawn in graphite.","II · A silver horizon where mountains disappear in haze.","III · The same trees again, viewed through a narrower frame."];
  for(const index of [7,8])station(index,20,7.2,"Turn a folio page",()=>{
    const label=folios[page++%folios.length];
    visit.record("folio","Reading room · Studied the landscape folios upstairs.");
    return note(index===7?"Photography":"Drawings & Prints","Landscape folio",label);
  });
  const reading=roomPosition(8);
  bench(-44,H,reading.z+8.9,1.5);
  hosts.push({x:-44,y:H,z:reading.z+8.9,facing:0,seated:true});
  let restored=false;
  const restoration=station(11,20,-6.3,"Compare the restoration",()=>{
    restored=!restored;
    comparison.visible=restored;
    if(visit.has("sketch"))visit.record("restoration","Completed · Shared the Painting Gallery sketch with the conservator.");
    return note("Conservation Studio",restored?"After treatment":"Before treatment",
      restored?"Cleaning revealed the original green pigment and the fine pencil lines beneath it.":"The paper was darkened by an old varnish. Compare it again to view the treated sample.");
  });
  for(let i=0;i<4;i++)box(restoration.x-.78+i*.48,H+1.025,restoration.z+.21,.23,.055,.075,i%2?brass:"#774f38");
  const comparison=box(restoration.x,H+1.46,restoration.z,.12,.87,.75,"#a1b587");
  box(restoration.x+.12,H+1.46,restoration.z,.12,.87,.75,"#796657");
  comparison.visible=false;
  hosts.push({x:restoration.x,y:H,z:restoration.z-1.1,facing:Math.PI});
  const workshop=station(10,15,1.55,"Rotate the design model",()=>{
    model.rotation.y+=Math.PI/4;
    visit.record("model","Design Gallery · Compared the rough limestone and polished metal model.");
  });
  const model=new T.Mesh(new T.BoxGeometry(.71,.65,.71),[
    hardware,hardware,doorMaterial,inset,inset,hardware
  ]);
  model.position.set(workshop.x,H+1.27,workshop.z);
  scene.add(model);
  let ribbonMode=0;
  station(9,20,5.2,"Change the light installation",()=>{
    ribbonMode=(ribbonMode+1)%3;
    visit.record("light","Immersive Art · Changed the ribbons to a new light pattern.");
  });
  bench(-5.5,H,17,2.6);
  bench(5.5,H,-19,2.6);
  box(5.5,H+.55,-20.1,.13,1.1,.13,brass,true);
  box(5.5,H+1.22,-20.2,.25,.22,.76,green);
  box(5.5,H+1.22,-20.58,.29,.26,.16,brass);
  action(5.5,H+1.35,-19,"Look out toward the garden",()=>note("Canopy walk","Above the pools","From this balcony you can see visitors trace the loop around the reflecting pools and birds bank beyond the northern terrace."));
  action(-5.5,H+1.35,17,"Look into the canopy",()=>note("Canopy walk","Above the roots","Light catches the leaves closest to the roof. The trunk and planter are one floor below."));
  return { active, hosts, openJournal, animateDoors, comparison, ribbonMode:()=>ribbonMode };
}
