import * as T from "three";
import { courtZ, dimensions as D, gardenEnd, stairTop } from "./dimensions";
import type { LightingMode } from "./lighting";

type Station = {x:number;y:number;z:number;facing:number;seated?:boolean};
export function addVisitors(scene: T.Scene, hosts: Station[] = []) {
  const routines: Station[][] = [
    [{x:-18.4,y:0,z:stairTop+6.1,facing:-1.5},{x:-19.3,y:0,z:stairTop+3.9,facing:0}],
    [{x:18,y:0,z:stairTop+4.6,facing:-1.4},{x:18.1,y:0,z:stairTop+9.8,facing:-1.4}],
    [{x:-13.6,y:0,z:courtZ+3,facing:-1.5},{x:-13.6,y:0,z:courtZ-6,facing:-1.5}],
    [{x:13.6,y:0,z:gardenEnd+6,facing:0},{x:13.6,y:0,z:courtZ-1,facing:1.5}],
    [{x:39,y:D.floorHeight,z:6.1,facing:-1.2},{x:40.5,y:D.floorHeight,z:6.3,facing:-1.2}],
    [{x:-18,y:D.floorHeight,z:0,facing:1.57},{x:-18,y:D.floorHeight,z:-6.5,facing:1.6}],
    ...[-1,1].flatMap(side=>[0,1].map(i=>[
      {x:side*13.6,y:0,z:-26-i*2,facing:0},
      {x:side*13.6,y:0,z:courtZ-i*5,facing:side*1.57},
    ])),
  ];
  let lightingMode:LightingMode="Late Noon";
  const roamingCount=24;
  const count = roamingCount + routines.length + hosts.length;
  const dummy = new T.Object3D();
  const skin = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 2),
    new T.MeshStandardMaterial(),
    count,
  );
  const cloth = new T.InstancedMesh(
    new T.CapsuleGeometry(1, 1, 3, 8),
    new T.MeshStandardMaterial(),
    count * 5,
  );
  const hair = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshStandardMaterial({ color: "#392922" }),
    count,
  );
  for (const mesh of [skin, cloth, hair]) {
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  for (let i = 0; i < count; i++) {
    const coat = new T.Color(
      ["#36576c", "#a8543d", "#d5b078", "#557258", "#825669", "#ded3bd"][i % 6],
    );
    skin.setColorAt(
      i,
      new T.Color(["#e6b58d", "#99664f", "#bd8968", "#754935"][i % 4]),
    );
    for (let part = 0; part < 5; part++)
      cloth.setColorAt(
        i * 5 + part,
        part < 3 ? coat : new T.Color(i % 2 ? "#484c50" : "#383433"),
      );
  }
  const visitors = Array.from({ length: count }, (_, i) => {
    const routine=routines[i-roamingCount];
    const host=hosts[i-roamingCount-routines.length];
    const station=host??routine?.[0];
    const upper = i >= 15;
    const inner = (upper ? D.openingRadius : D.planterRadius) + 1.25;
    const outer = D.atriumHalf - 3;
    const radius = inner + (outer - inner) * (0.15 + Math.random() * 0.65);
    const angle = i * 2.39996;
    const x = Math.cos(angle) * radius,
      z = Math.sin(angle) * radius;
    return {
      x,
      z,
      targetX: x,
      targetZ: z,
      facing: station?.facing ?? angle,
      routine, host, stop:0, gardenVisitor: i>=roamingCount+6 && i<roamingCount+routines.length,
      inner,
      outer,
      y: station?.y ?? (upper ? D.floorHeight : 0),
      speed: 0.7 + Math.random() * 0.45,
      wait: Math.random() * 3,
      phase: Math.random() * 6,
      swing: 0,
    };
  });
  function chooseDestination(visitor: (typeof visitors)[number]) {
    if(visitor.host)return;
    if(visitor.routine){
      visitor.stop=(visitor.stop+1)%visitor.routine.length;
      const destination=visitor.routine[visitor.stop];
      visitor.targetX=destination.x;
      visitor.targetZ=visitor.gardenVisitor&&visitor.stop===1
        ? (lightingMode==="Night"?-19:lightingMode==="Late Noon"?destination.z+11:destination.z)
        : destination.z;
      return;
    }
    for (let attempt = 0; attempt < 18; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const length = 2.5 + Math.random() * 5.5;
      const dx = Math.cos(angle) * length,
        dz = Math.sin(angle) * length;
      const x = visitor.x + dx,
        z = visitor.z + dz;
      const closest = T.MathUtils.clamp(
        -(visitor.x * dx + visitor.z * dz) / (length * length),
        0,
        1,
      );
      if (
        Math.hypot(x, z) > visitor.outer ||
        Math.hypot(visitor.x + dx * closest, visitor.z + dz * closest) <
          visitor.inner
      )
        continue;
      visitor.targetX = x;
      visitor.targetZ = z;
      return;
    }
    visitor.wait = 0.5;
  }
  let previousTime = 0;
  function update(time: number) {
    const dt = Math.min(0.1, Math.max(0, time - previousTime));
    previousTime = time;
    for (let i = 0; i < count; i++) {
      const visitor = visitors[i];
      const dx = visitor.targetX - visitor.x,
        dz = visitor.targetZ - visitor.z;
      const distance = Math.hypot(dx, dz);
      let walking = false;
      if (distance > 0.001) {
        const desired = Math.atan2(-dx, -dz);
        const difference = Math.atan2(
          Math.sin(desired - visitor.facing),
          Math.cos(desired - visitor.facing),
        );
        visitor.facing += T.MathUtils.clamp(difference, -4 * dt, 4 * dt);
        if (Math.abs(difference) < 0.45) {
          const step = Math.min(distance, visitor.speed * dt);
          visitor.x += (dx / distance) * step;
          visitor.z += (dz / distance) * step;
          visitor.phase += step * 6;
          walking = true;
          if (step >= distance) visitor.wait = visitor.routine ? 6 + Math.random()*8 : 1.4 + Math.random() * 7;
        }
      } else {
        if(visitor.routine && visitor.wait>0){
          const bearing=visitor.routine[visitor.stop].facing;
          const turn=Math.atan2(Math.sin(bearing-visitor.facing),Math.cos(bearing-visitor.facing));
          visitor.facing+=T.MathUtils.clamp(turn,-dt*2,dt*2);
        }
        visitor.wait -= dt;
        if (visitor.wait <= 0) chooseDestination(visitor);
      }
      visitor.swing = T.MathUtils.lerp(
        visitor.swing,
        walking ? 0.53 : 0,
        Math.min(1, dt * 8),
      );
      const { x, y, z, facing } = visitor;
      const scale = 0.84 + (i % 5) * 0.055;
      const stride = Math.sin(visitor.phase) * visitor.swing;
      function part(
        mesh: T.InstancedMesh,
        index: number,
        offset: number,
        height: number,
        width: number,
        elongation: number,
        depth: number,
        swing = 0,
      ) {
        dummy.position.set(
          x + Math.cos(facing) * offset * scale,
          y + (visitor.host?.seated ? (elongation === 0.276 ? .32 : height-.38) : height) * scale,
          z - Math.sin(facing) * offset * scale,
        );
        dummy.rotation.set(swing, facing, 0, "YXZ");
        dummy.scale.set(width * scale, elongation * scale, depth * scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      }
      part(skin, i, 0, 1.57, 0.105, 0.135, 0.108);
      part(hair, i, 0, 1.64, 0.11, 0.086, 0.114);
      part(cloth, i * 5, 0, 1.18, 0.196, 0.229, 0.108);
      for (const sign of [-1, 1]) {
        const side = (sign + 1) / 2;
        part(
          cloth,
          i * 5 + 1 + side,
          sign * 0.205,
          1.11,
          0.047,
          0.177,
          0.047,
          stride * -sign,
        );
        part(
          cloth,
          i * 5 + 3 + side,
          sign * 0.094,
          0.44,
          0.071,
          0.276,
          0.074,
          stride * sign,
        );
      }
    }
    for (const mesh of [skin, cloth, hair])
      mesh.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { update, setLighting(mode:LightingMode){lightingMode=mode;}, meshes: [skin, cloth, hair] };
}
