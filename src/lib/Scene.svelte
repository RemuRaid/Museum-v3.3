<script lang="ts">
  import { useThrelte, useTask } from "@threlte/core";
  import { onMount } from "svelte";
  import { PerspectiveCamera, Vector3, MeshStandardMaterial } from "three";
  import type { Activity } from "./activities";
  import { buildWorld } from "./world";
  import type { TouchInput } from "./TouchControls.svelte";
  import type { LightingMode } from "./lighting";
  import { lightingPresets } from "./lighting";
  import { rooms } from "./collection";
  import {
    dimensions as D,
    insideFloor,
    surfaceHeight as floor,

    spawnZ,
    southEnd,
    stairTop,
    outerWall,
    sculptureVoid,
  } from "./dimensions";
  let {
    active,
    started,
    sensitivity,
    touchInput,
    lighting,
    onPrompt,
    onInspect,
    onPlace,
    onSound,
    journalRequest,
  }: {
    active: boolean;
    started: boolean;
    sensitivity: number;
    touchInput: TouchInput;
    lighting: LightingMode;
    onPrompt: (v: string) => void;
    onInspect: (v: { title: string; label: string; room: string }) => void;
    onPlace: (v: string) => void;
    onSound: (kind: "door" | "page" | "step") => void;
    journalRequest: number;
  } = $props();
  const { scene, camera, renderer } = useThrelte();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const cam = camera.current as PerspectiveCamera;
  cam.fov = 68;
  cam.updateProjectionMatrix();
  cam.rotation.order = "YXZ";
  const world = buildWorld(scene),
    keys = new Set<string>(),
    pos = new Vector3(0, 0, spawnZ),
    dir = new Vector3(),
    delta = new Vector3();
  $effect(() => {
    world.setLighting(lighting);
  });
  let yaw = 0,
    pitch = 0.12,
    time = 0,
    velocity = 0,

    target: (typeof world.exhibits)[number] | undefined;
  let activity: Activity | undefined, seated=false, stepDistance=0;
  $effect(() => { if(journalRequest) onInspect(world.activities.openJournal()); });
  function valid(x: number, z: number) {
    const y = pos.y,
      r = 0.28;
    if (!insideFloor(x, z, y, r)) return false;
    if (Math.abs(floor(x, z, y) - y) > 0.26) return false;
    return !world.blocks.some(
      ([a, b, c, d, lo, hi]) =>
        x > a - r &&
        x < b + r &&
        z > c - r &&
        z < d + r &&
        y + 1.6 > lo &&
        y + 0.05 < hi,
    );
  }
  function clear() {
    keys.clear();
  }
  function key(e: KeyboardEvent) {
    if (!active) return;
    if (
      ["KeyW", "KeyS", "KeyA", "KeyD", "ShiftLeft", "ShiftRight"].includes(
        e.code,
      )
    ) {
      keys.add(e.code);
      e.preventDefault();
    }
    if (e.code === "KeyE" && !e.repeat) interact();
    if (e.code === "KeyJ" && !e.repeat) onInspect(world.activities.openJournal());
  }

  function interact() {
    if (seated) { seated=false; return; }
    if (activity) {
      const prompt=activity.prompt();
      const result=activity.use();
      if (prompt.startsWith("Open Main Hall")) onSound("door");
      if (prompt.startsWith("Turn a folio")) onSound("page");
      if (activity.seat) { seated=true;return; }
      if (result) onInspect(result);
      return;
    }
    if (target) {
      if (target.roomIndex === 4) {
        world.awaken();
        const m = target.art.material;
        if (m instanceof MeshStandardMaterial) {
          const glow = m.clone();
          glow.emissive.set("#669bff");
          target.art.material = glow;
        }
      }
      onInspect(target);
    }
  }
  function up(e: KeyboardEvent) {
    keys.delete(e.code);
  }
  function mouse(e: MouseEvent) {
    if (active && document.pointerLockElement)
      turn(e.movementX, e.movementY, 0.0018);
  }
  function turn(x: number, y: number, rate: number) {
    yaw -= x * rate * sensitivity;
    pitch = Math.max(-1.45, Math.min(1.45, pitch - y * rate * sensitivity));
  }
  onMount(() => {
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", up);
    window.addEventListener("mousemove", mouse);
    window.addEventListener("blur", clear);
    document.addEventListener("pointerlockchange", clear);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
      window.removeEventListener("mousemove", mouse);
      window.removeEventListener("blur", clear);
      document.removeEventListener("pointerlockchange", clear);
    };
  });
  useTask((dt) => {
    dt = Math.min(dt, 0.09);
    time += dt;
    if(world.update(time, pos, dt))renderer.shadowMap.needsUpdate=true;
    renderer.toneMappingExposure += (lightingPresets[lighting].exposure-renderer.toneMappingExposure)*(1-Math.exp(-dt*3));
    if(world.activities.animateDoors(dt)) renderer.shadowMap.needsUpdate=true;
    if (!started) {
      cam.position.set(-1.8, 2.1, spawnZ + 1);
      cam.lookAt(0, 2.3, southEnd);
      return;
    }
    if (active) {
      turn(touchInput.lookX, touchInput.lookY, 0.004);
      touchInput.lookX = touchInput.lookY = 0;
      if (touchInput.interact) {
        touchInput.interact = false;
        interact();
      }
      const dx =
          Number(keys.has("KeyD")) - Number(keys.has("KeyA")) + touchInput.x,
        dz = Number(keys.has("KeyS")) - Number(keys.has("KeyW")) + touchInput.z;
      if(seated && (dx!==0 || dz!==0)) seated=false;
      const lastX=pos.x,lastZ=pos.z;
      const distance =
          ((touchInput.sprint || keys.has("ShiftLeft") || keys.has("ShiftRight")
            ? 7
            : 4) *
            dt) /
          Math.max(1, Math.hypot(dx, dz)),
        steps = Math.max(1, Math.ceil(distance / 0.09));
      for (let k = 0; k < steps; k++) {
        const x =
            pos.x +
            ((dx * Math.cos(yaw) + dz * Math.sin(yaw)) * distance) / steps,
          z =
            pos.z +
            ((dz * Math.cos(yaw) - dx * Math.sin(yaw)) * distance) / steps;
        if (valid(x, pos.z)) pos.x = x;
        if (valid(pos.x, z)) pos.z = z;
        const h = floor(pos.x, pos.z, pos.y);
        velocity -= (9.8 * dt) / steps;
        pos.y += (velocity * dt) / steps;
        if (pos.y <= h) {
          pos.y = h;
          velocity = 0;
        }
      }
      stepDistance+=Math.hypot(pos.x-lastX,pos.z-lastZ);
      if(stepDistance>2){stepDistance=0;onSound("step");}
      if (pos.y < -5) pos.set(0, 0, spawnZ);
    }
    cam.position.copy(pos);
    cam.position.y += seated ? 1.18 : 1.7;
    cam.rotation.set(pitch, yaw, 0, "YXZ");
    cam.getWorldDirection(dir);
    target = world.exhibits.find((e) => {
      delta.copy(e.p).sub(cam.position);
      return delta.length() < 4.8 && delta.normalize().dot(dir) > 0.89;
    });
    let best=Infinity;
    activity=undefined;
    for(const candidate of world.activities.active){
      if(!candidate.prompt()) continue;
      delta.copy(candidate.position).sub(cam.position);
      const distance=delta.length(), alignment=delta.normalize().dot(dir);
      if(distance<4 && alignment>.86 && distance/alignment<best){
        best=distance/alignment;
        activity=candidate;
      }
    }
    onPrompt(seated ? "Stand up" : activity?.prompt() ?? (target ? "Inspect " + target.title : ""));
    onPlace(
      pos.x > outerWall && pos.y > 5 ? "Sky Gallery"
        : pos.x >= sculptureVoid.west && pos.z >= sculptureVoid.north && pos.z <= sculptureVoid.south && pos.y < 3
          ? "Sculpture Hall"
        : pos.z < -1.5 * D.galleryWidth ? "Sculpture Garden"
        : Math.abs(pos.x) > D.atriumHalf
        ? rooms[
            (pos.y >= D.floorHeight - 0.28 ? 6 : 0) +
              (pos.x > 0 ? 3 : 0) +
              Math.min(2, Math.max(0, Math.round(pos.z / D.galleryWidth) + 1))
          ][0]
        : pos.z < -D.atriumHalf
          ? "Sculpture Garden"
          : pos.z > southEnd
            ? "Arrival Room"
            : pos.z > stairTop && pos.z < stairTop+14 && pos.y < 1 && Math.abs(pos.x) > D.atriumHalf-9
              ? (pos.x<0 ? "Café Sol" : "Museum Shop")
            : pos.z > stairTop
              ? "Entrance Hall"
              : pos.y >= D.floorHeight - 0.28
                ? "Canopy Balcony"
                : "Tree Atrium",
    );
  });
</script>
