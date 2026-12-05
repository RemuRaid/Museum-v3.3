<script lang="ts">
  import { useThrelte, useTask } from "@threlte/core";
  import { onMount } from "svelte";
  import { PerspectiveCamera, Vector3, MeshStandardMaterial } from "three";
  import { buildWorld } from "./world";
  import type { TouchInput } from "./TouchControls.svelte";
  import type { LightingMode } from "./lighting";
  import { lightingPresets } from "./lighting";
  import { rooms } from "./collection";
  import {
    dimensions as D,
    insideFloor,
    surfaceHeight as floor,
    liftZ,
    spawnZ,
    southEnd,
    stairTop,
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
  }: {
    active: boolean;
    started: boolean;
    sensitivity: number;
    touchInput: TouchInput;
    lighting: LightingMode;
    onPrompt: (v: string) => void;
    onInspect: (v: { title: string; label: string; room: string }) => void;
    onPlace: (v: string) => void;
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
    renderer.toneMappingExposure = lightingPresets[lighting].exposure;
    renderer.shadowMap.needsUpdate = true;
  });
  let yaw = 0,
    pitch = 0.12,
    time = 0,
    velocity = 0,
    prompt = "",
    target: (typeof world.exhibits)[number] | undefined;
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
  }
  function interact() {
    if (prompt.includes("lift")) {
      pos.y = pos.y > D.floorHeight / 2 ? 0 : D.floorHeight;
      velocity = 0;
    } else if (target) {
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
    world.update(time, pos);
    if (!started) {
      cam.position.set(-1.8, 2.1, spawnZ + 1);
      cam.lookAt(0, 2.25, southEnd + 6);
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
      if (pos.y < -5) pos.set(0, 0, spawnZ);
    }
    cam.position.copy(pos);
    cam.position.y += 1.7;
    cam.rotation.set(pitch, yaw, 0, "YXZ");
    cam.getWorldDirection(dir);
    target = world.exhibits.find((e) => {
      delta.copy(e.p).sub(cam.position);
      return delta.length() < 4.8 && delta.normalize().dot(dir) > 0.89;
    });
    prompt =
      Math.hypot(pos.x, pos.z - liftZ) < 2
        ? "Use lift · " +
          (pos.y > D.floorHeight / 2 ? "ground floor" : "second floor")
        : target
          ? "Inspect " + target.title
          : "";
    onPrompt(prompt);
    onPlace(
      Math.abs(pos.x) > D.atriumHalf
        ? rooms[
            (pos.y >= D.floorHeight - 0.28 ? 6 : 0) +
              (pos.x > 0 ? 3 : 0) +
              Math.min(2, Math.max(0, Math.round(pos.z / D.galleryWidth) + 1))
          ][0]
        : pos.z < -D.atriumHalf
          ? "Sculpture Garden"
          : pos.z > southEnd
            ? "Arrival Room"
            : pos.z > stairTop
              ? "Entrance Hall"
              : pos.y >= D.floorHeight - 0.28
                ? "Canopy Balcony"
                : "Tree Atrium",
    );
  });
</script>
