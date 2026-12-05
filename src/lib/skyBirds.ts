import * as T from "three";
import { courtZ, dimensions as D, gardenEnd } from "./dimensions";

export function addSkyBirds(scene: T.Scene) {
  const wings = new T.BufferGeometry();
  wings.setAttribute("position", new T.Float32BufferAttribute([
    0,0,-.14, 0,0,.22, .54,0,.15,
    .54,0,.15, 0,0,-.14, .8,0,.24,
  ],3));
  const flock = new T.InstancedMesh(wings,new T.MeshBasicMaterial({
    color:"#525e70",side:T.DoubleSide,fog:true,
  }),14);
  flock.frustumCulled=false;
  scene.add(flock);
  const butterflies=new T.InstancedMesh(
    new T.PlaneGeometry(.16,.095),
    new T.MeshBasicMaterial({color:"#dca969",side:T.DoubleSide}),
    8,
  );
  butterflies.frustumCulled=false;
  scene.add(butterflies);
  const bird=new T.Object3D(),wing=new T.Object3D();
  const matrix=new T.Matrix4();
  return (time:number,night=0,day=0)=>{
    for(let i=0;i<7;i++){
      const angle=time*.095-i*.16, radius=24+i*1.65;
      const landing=i<3?day*(.5+.5*Math.sin(time*.17+i*2))**2:0;
      bird.position.set(
        T.MathUtils.lerp(Math.sin(angle)*radius,5.25+i*.65,landing),
        T.MathUtils.lerp(4.5+i*.46+Math.sin(angle*2+i)*.8,.42,landing),
        T.MathUtils.lerp(gardenEnd-22+Math.cos(angle)*D.gardenLength*.28,courtZ-10-i*.8,landing));
      bird.scale.setScalar(1-night*.88);
      bird.rotation.x=bird.rotation.z=0;
      bird.rotation.y=Math.atan2(Math.cos(angle)*radius,-Math.sin(angle)*D.gardenLength*.28);
      bird.updateMatrix();
      for(const side of [-1,1]){
        wing.scale.x=side;
        wing.rotation.z=side*(.18+Math.sin(time*5.2+i)*.71*(1-landing));
        wing.updateMatrix();
        flock.setMatrixAt(i*2+(side+1)/2,matrix.multiplyMatrices(bird.matrix,wing.matrix));
      }
    }
    flock.instanceMatrix.needsUpdate=true;
    for(let i=0;i<8;i++){
      const phase=time*.7+i*2.37;
      bird.position.set((i%2?1:-1)*(16.65+Math.sin(phase)*.63),
        .82+Math.sin(phase*1.61)*.35-night*.22,
        T.MathUtils.lerp(gardenEnd+9+i*1.65+Math.cos(phase)*.58,-59+i*5+Math.cos(phase)*.56,night));
      bird.scale.setScalar(1-night*.28);
      bird.rotation.set(Math.sin(time*13+i)*1.15,phase,0);
      bird.updateMatrix();
      butterflies.setMatrixAt(i,bird.matrix);
    }
    butterflies.instanceMatrix.needsUpdate=true;
    butterflies.material.color.setRGB(.72+night*.25,.48+night*.39,.19+night*.58);
  };
}
