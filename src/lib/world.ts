import { addSkyBirds } from "./skyBirds";
import { glazing } from "./glazing";
import {
  dimensions as D,
  outerWall,
  stairTop,
  stairFoot,
  southEnd,

  gardenEnd,
  courtZ,
  stairInner,
  stairOuter,
  roomPosition,
} from "./dimensions";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as T from "three";
import { addVisitors } from "./visitors";
import { addPlanting } from "./planting";
import { foyerDoor, foyerEnd, foyerHalf } from "./dimensions";
import { rooms } from "./collection";
import { galleryLayouts } from "./galleryLayouts";
import { surfaceTexture } from "./surfaceTextures";
import {
  galleryLighting,
  lightingPresets,
  type LightingMode,
} from "./lighting";
export function buildWorld(scene: T.Scene) {
  let seed = 813;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const mats = new Map<string, T.MeshStandardMaterial>();
  function mat(color: string) {
    if (!mats.has(color))
      mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.78 }));
    return mats.get(color)!;
  }
  const cube = new T.BoxGeometry(),
    round = new T.CylinderGeometry(1, 1, 1, 24),
    orb = new T.IcosahedronGeometry(1, 1);
  const blocks: number[][] = [],
    exhibits: {
      p: T.Vector3;
      title: string;
      label: string;
      room: string;
      roomIndex: number;
      art: T.Mesh;
    }[] = [];
  function mesh(
    g: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
  ) {
    const m = new T.Mesh(g, mat(c));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    scene.add(m);
    return m;
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    solid = false,
  ) {
    if (solid)
      blocks.push([
        x - w / 2,
        x + w / 2,
        z - d / 2,
        z + d / 2,
        y - h / 2,
        y + h / 2,
      ]);
    return mesh(cube, c, x, y, z, w, h, d);
  }
  const stone = "#ded1b7",
    trim = "#f2e3c9",
    gold = "#a8814f",
    wood = "#78513a",
    green = "#667b4c";
  const limestone = surfaceTexture("stone");
  const sandstone = surfaceTexture("sandstone");
  const plaster = surfaceTexture("plaster");
  const paving = surfaceTexture("paving");
  for (const color of new Set([
    stone,
    trim,
    "#374a43",
    ...rooms.map((room) => room[1]),
  ])) {
    const material = mat(color);
    material.map = limestone;
    material.bumpMap = limestone;
    material.bumpScale = 0.032;
  }
  const grain = surfaceTexture("wood");
  Object.assign(mat(wood), {
    map: grain,
    bumpMap: grain,
    bumpScale: 0.034,
    roughness: 0.63,
  });
  const brushed = surfaceTexture("metal");
  Object.assign(mat(gold), {
    map: brushed,
    roughnessMap: brushed,
    metalness: 0.35,
    roughness: 0.59,
  });
  const galleryFinishes = rooms.map(([, color], i) => {
    const map =
      i === 0 ? sandstone : [2, 7, 8].includes(i) ? plaster : limestone;
    return new T.MeshStandardMaterial({
      color,
      map,
      bumpMap: map,
      bumpScale: i === 0 ? 0.045 : 0.021,
      roughness: 0.91,
    });
  });
  const pathFinish = new T.MeshStandardMaterial({
    color: "#c9bda3",
    map: paving,
    bumpMap: paving,
    bumpScale: 0.028,
    roughness: 0.87,
  });
  const poolFinish = new T.MeshStandardMaterial({
    color: "#5a6560",
    map: limestone,
    bumpMap: limestone,
    bumpScale: 0.024,
    roughness: 0.7,
  });
  // Keep box textures at a consistent scale across differently sized surfaces.
  function finishBox(
    object: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>,
    finish: T.MeshStandardMaterial,
  ) {
    const geometry = cube.clone();
    const uv = geometry.attributes.uv,
      normal = geometry.attributes.normal;
    const { x, y, z } = object.scale;
    for (let i = 0; i < uv.count; i++) {
      const u = normal.getX(i) !== 0 ? z : x;
      const v = normal.getY(i) !== 0 ? z : y;
      uv.setXY(
        i,
        (uv.getX(i) * u + object.position.x * 0.37) / 8,
        (uv.getY(i) * v + object.position.z * 0.41) / 8,
      );
    }
    object.geometry = geometry;
    object.material = finish;
  }
  function cyl(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: string,
  ) {
    return mesh(round, c, x, y, z, r, h, r);
  }
  function rod(a: T.Vector3, b: T.Vector3, r: number, c: string, taper = 1) {
    const mid = a.clone().lerp(b, 0.5),
      geometry = new T.CylinderGeometry(
        r * taper,
        r,
        a.distanceTo(b),
        c === "#73533b" && r > 0.28 ? 48 : 10,
        c === "#73533b" && r > 0.28 ? 7 : 1,
      ),
      m = mesh(geometry, c, mid.x, mid.y, mid.z);
    if (c === "#73533b" && r > 0.28) {
      const points = geometry.attributes.position;
      for (let i = 0; i < points.count; i++) {
        const x = points.getX(i),
          y = points.getY(i),
          z = points.getZ(i);
        const a = Math.atan2(z, x);
        const flute =
          1 +
          0.095 * Math.cos(a * 9 + y * 0.45) +
          0.05 * Math.sin(a * 17 - y * 0.73);
        points.setXYZ(i, x * flute, y, z * flute);
      }
      geometry.computeVertexNormals();
    }
    m.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
    return m;
  }
  function sign(
    s: string,
    x: number,
    y: number,
    z: number,
    rotation = 0,
    w = 4,
  ) {
    const ca = document.createElement("canvas");
    ca.width = 1024;
    ca.height = 128;
    const ctx = ca.getContext("2d")!;
    ctx.fillStyle = "#eee4ce";
    ctx.fillRect(0, 0, 1024, 128);
    ctx.fillStyle = "#3e493c";
    ctx.textAlign = "center";
    ctx.font = "52px Georgia";
    ctx.fillText(s, 512, 81, 980);
    const tex = new T.CanvasTexture(ca);
    tex.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(
      new T.PlaneGeometry(w, w / 8),
      new T.MeshBasicMaterial({ map: tex }),
    );
    m.position.set(x, y, z);
    m.rotation.y = rotation;
    scene.add(m);
  }
  // Continuous floor and an actual opening in the upper slab.
  const A = D.atriumHalf,
    H = D.floorHeight;
  const marble = box(
    0,
    -0.35,
    (southEnd - A) / 2,
    2 * A,
    0.7,
    southEnd + A,
    stone,
  );
  const tile = document.createElement("canvas");
  tile.width = tile.height = 256;
  const painter = tile.getContext("2d")!;
  painter.fillStyle = "#fffbf2";
  painter.fillRect(0, 0, 256, 256);
  for (let vein = 0; vein < 16; vein++) {
    painter.beginPath();
    const start = rand() * 300 - 64;
    painter.moveTo(start, 0);
    painter.bezierCurveTo(start - 40, 86, start + 95, 175, start + 70, 256);
    painter.lineWidth = 0.4 + rand();
    painter.strokeStyle = "rgba(144,132,111,.18)";
    painter.stroke();
  }
  painter.strokeStyle = "rgba(153,143,122,.37)";
  painter.strokeRect(0, 0, 256, 256);
  const tileTexture = new T.CanvasTexture(tile);
  tileTexture.colorSpace = T.SRGBColorSpace;
  tileTexture.wrapS = tileTexture.wrapT = T.RepeatWrapping;
  tileTexture.repeat.set((2 * A) / 2.6, (southEnd + A) / 2.6);
  marble.material = mat(stone).clone();
  marble.material.map = tileTexture;
  marble.material.bumpMap = tileTexture;
  marble.material.bumpScale = 0.014;
  marble.material.roughness = 0.48;
  const slab = new T.Shape();
  slab.moveTo(-A, -stairTop);
  slab.lineTo(A, -stairTop);
  slab.lineTo(A, A);
  slab.lineTo(-A, A);
  slab.closePath();
  const hole = new T.Path();
  hole.absarc(0, 0, D.openingRadius, 0, Math.PI * 2, true);
  slab.holes.push(hole);
  const balcony = mesh(
    new T.ExtrudeGeometry(slab, {
      depth: 0.4,
      bevelEnabled: false,
      curveSegments: 64,
    }),
    stone,
    0,
    H - 0.4,
    0,
  );
  balcony.rotation.x = -Math.PI / 2;
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const hallMid = (stairTop + stairFoot) / 2;
  // The vestibule is open through both stories. The rear landing connects the two stairs.
  box(0, H - 0.2, stairFoot + D.rearLanding / 2, 2 * A, 0.4, D.rearLanding, stone);
  function rail(x1: number, z1: number, x2: number, z2: number, y: number) {
    blocks.push([
      Math.min(x1, x2) - 0.07,
      Math.max(x1, x2) + 0.07,
      Math.min(z1, z2) - 0.07,
      Math.max(z1, z2) + 0.07,
      y,
      y + 1.1,
    ]);
    const count = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 2);
    for (let k = 0; k <= count; k++)
      cyl(
        x1 + ((x2 - x1) * k) / count,
        y + 0.55,
        z1 + ((z2 - z1) * k) / count,
        0.07,
        1.1,
        gold,
      );
    for (const h of [0.48, 1.1])
      rod(v(x1, y + h, z1), v(x2, y + h, z2), 0.065, gold);
  }
  rail(-stairOuter, stairFoot, stairOuter, stairFoot, H);
  rail(-stairInner, stairTop, stairInner, stairTop, H);
  rail(-A, southEnd, A, southEnd, H);
  for (const side of [-1, 1]) {
    rail(side * (A - 0.1), stairFoot, side * (A - 0.1), southEnd, H);
    rail(side * (A - 0.1), stairFoot, side * (A - 0.1), southEnd, 0);
  }
  rail(-A, southEnd, -foyerHalf, southEnd, 0);
  rail(foyerHalf, southEnd, A, southEnd, 0);
  const foyerMid = (southEnd + foyerEnd) / 2;
  const foyerDepth = foyerEnd - southEnd;
  const foyerWall = "#e6d6bf";
  finishBox(box(0,-.2,foyerMid,2*foyerHalf,.4,foyerDepth,stone),pathFinish);
  box(0,4.9,foyerMid,2*foyerHalf,.26,foyerDepth,"#9e8465");
  box(0, 2.45, foyerEnd, 2 * foyerHalf, 4.9, 0.35, foyerWall, true);
  for (const side of [-1, 1])
    box(
      side * foyerHalf,
      2.45,
      foyerMid,
      0.35,
      4.9,
      foyerDepth,
      foyerWall,
      true,
    );
  for (const [left, right] of [
    [-foyerHalf, foyerDoor.left],
    [foyerDoor.right, foyerHalf],
  ]) {
    box(
      (left + right) / 2,
      2.45,
      southEnd,
      right - left,
      4.9,
      0.42,
      foyerWall,
      true,
    );
  }
  const portal = (foyerDoor.left + foyerDoor.right) / 2;
  box(
    portal,
    4.35,
    southEnd,
    foyerDoor.right - foyerDoor.left,
    1.15,
    0.42,
    trim,
    true,
  );
  const screenZ = foyerMid + 0.55;
  box(-1, 2.45, screenZ, 10, 4.9, 0.42, foyerWall, true);

  const wainscot="#ad916f";
  box(-1,.48,screenZ+.235,10,.96,.06,wainscot);
  box(-1,1,screenZ+.27,10,.09,.13,trim);
  sign("THE MUSEUM OF WORLDS",-1,3.12,screenZ+.25,0,5.7);
  sign("Main Hall  →",-1,2.4,screenZ+.25,0,3.2);
  for(const side of [-1,1]){
    const wall=side*(foyerHalf-.2);
    box(wall,.49,foyerMid,.11,.98,foyerDepth,wainscot);
    box(wall,1,foyerMid,.19,.09,foyerDepth,trim);
    box(wall,4.53,foyerMid,.28,.19,foyerDepth,trim);
    for(const z of [foyerMid-3,foyerMid+1,foyerMid+5]){
      box(wall,2.77,z,.3,3.65,.3,trim);
      box(wall,.17,z,.46,.34,.49,stone);
    }
    const jamb=portal+side*1.5;
    box(jamb,1.19,screenZ,.18,2.38,.44,trim);
    box(jamb+side*.16,1.17,screenZ+.66,.13,2.34,1.3,"#35493b");
    for(const h of [.62,1.72])box(jamb+side*.085,h,screenZ+.65,.035,.8,1.03,"#58664f");
    box(jamb+side*.077,1.09,screenZ+1.13,.055,.22,.055,gold);
  }
  mesh(new T.TorusGeometry(1.5,.11,10,48,Math.PI),trim,portal,2.38,screenZ+.1);
  sign("Main Hall",portal,4.27,screenZ+.13,0,2.3);
  sign("Atrium",portal,3.98,southEnd+.25,0,2.5);
  const deskZ=screenZ+2.7;
  box(-3.8,.89,deskZ,2.35,.15,1.08,wood,true);
  for(const x of [-4.74,-2.86])for(const z of [deskZ-.39,deskZ+.39]){
    box(x,.42,z,.14,.84,.14,wood,true);
  }
  for(let i=0;i<7;i++)box(-3.8+(i%2)*.055,1+i*.054,deskZ,.87,.046,.61,i%2?"#a18160":"#35493b");
  sign("Visitor guides",-3.8,.73,deskZ+.55,0,1.6);
  const sconce = new T.MeshStandardMaterial({
    color: "#ffe4aa",
    emissive: "#eaaa55",
    emissiveIntensity: 1.2,
  });
  for (const x of [-6.9, 6.9]) {
    for (const z of [foyerMid - 3, foyerMid + 4]) {
      box(x, 2.7, z, 0.2, 0.67, 0.24, gold).material = sconce;
      scene.add(
        new T.PointLight("#ffca83", 16, 9, 2)
          .translateX(x)
          .translateY(2.7)
          .translateZ(z),
      );
    }
  }

  for(const z of [foyerMid-3,foyerMid+1,foyerMid+5])
    box(0,4.57,z,2*foyerHalf,.18,.22,trim);
  for(const x of [-2,5.5]){
    box(x,4.27,screenZ+1.7,.055,.6,.055,gold);
    box(x,3.98,screenZ+1.7,.69,.13,.52,gold);
    box(x,3.88,screenZ+1.7,.55,.1,.4,trim).material=sconce;
    const light=new T.PointLight("#ffdaae",37,9,2);
    light.position.set(x,3.7,screenZ+1.7);
    scene.add(light);
  }
  const archRadius = stairInner - 0.7;
  // A barrel vault joins the entrance portals above the double-height nave.
  const vaultStart = stairTop + 0.2,
    vaultEnd = southEnd - 0.5;
  const vault = new T.Mesh(
    new T.CylinderGeometry(
      archRadius,
      archRadius,
      vaultEnd - vaultStart,
      48,
      1,
      true,
      -Math.PI / 2,
      Math.PI,
    ),
    glazing(), 
  );
  vault.rotation.x = Math.PI / 2;
  vault.scale.z = -1;
  vault.position.set(0, 7.2, (vaultStart + vaultEnd) / 2);
  scene.add(vault);
  for (let rib = 0; rib <= 8; rib++) {
    const angle = (Math.PI * rib) / 8;
    const x = archRadius * Math.cos(angle),
      y = 7.2 + archRadius * Math.sin(angle);
    rod(v(x, y, vaultStart), v(x, y, vaultEnd), 0.075, gold);
  }
  for (const z of [stairTop + 0.2, southEnd - 0.5]) {
    for (const side of [-1, 1]) {
      const x = side * archRadius;
      box(x, 3.6, z, 0.85, 7.2, 1.1, trim, true);
      box(x, 0.25, z, 1.25, 0.5, 1.5, stone, true);
      box(x, 7.05, z, 1.2, 0.38, 1.4, gold);
    }
    for (const offset of [-0.36, 0.36])
      mesh(
        new T.TorusGeometry(archRadius, 0.44, 10, 64, Math.PI),
        trim,
        0,
        7.2,
        z + offset,
      );
  }
  for (const side of [-1, 1]) {
    box(
      (side * (A + stairOuter)) / 2,
      H - 0.2,
      hallMid,
      A - stairOuter,
      0.4,
      D.stairRun,
      stone,
    );
    rail(side * stairOuter, stairTop, side * stairOuter, stairFoot, H);
    for (let j = 0; j < D.stairSteps; j++) {
      const h = (H * (D.stairSteps - j)) / D.stairSteps;
      box(
        side * D.stairOffset,
        h / 2,
        stairTop + ((j + 0.5) * D.stairRun) / D.stairSteps,
        D.stairWidth,
        h,
        D.stairRun / D.stairSteps,
        stone,
      );
      finishBox(
        box(
          side * D.stairOffset,
          h + 0.002,
          stairTop + ((j + 0.91) * D.stairRun) / D.stairSteps,
          D.stairWidth - 0.1,
          0.004,
          0.038,
          stone,
        ),
        pathFinish,
      );
    }
    for (const edge of [stairInner, stairOuter]) {
      for (let j = 0; j < D.stairSteps; j++) {
        const z = stairTop + (j * D.stairRun) / D.stairSteps,
          h = H * (1 - j / D.stairSteps);
        blocks.push([
          side * edge - 0.06,
          side * edge + 0.06,
          z,
          z + D.stairRun / D.stairSteps,
          h - 0.2,
          h + 1.05,
        ]);
      }
      rod(
        v(side * edge, H + 1.02, stairTop),
        v(side * edge, 1.02, stairFoot),
        0.075,
        gold,
      );
      for (let j = 0; j <= 10; j++)
        cyl(
          side * edge,
          H * (1 - j / 10) + 0.5,
          stairTop + (D.stairRun * j) / 10,
          0.055,
          1,
          gold,
        );
    }
    box(side * (A - 0.18), 7, hallMid, 0.36, 14, D.stairRun, stone, true);
    box(side * (A - 3), 2.1, hallMid + 3.3, 6, 4.2, 0.3, trim, true);
    box(side * (A - 3), 4.3, hallMid, 6, 0.3, 6.8, trim);
    sign(
      side < 0 ? "Café Sol" : "Museum Shop",
      side * (A - 3),
      3.2,
      hallMid + 3.12,
      Math.PI,
    );
    if (side < 0)
      for (const dz of [-1.4, 1.4]) {
        const x = side * (A - 3),
          z = hallMid + dz;
        cyl(x, 0.54, z, 0.12, 1.08, gold);
        cyl(x, 1.08, z, 0.87, 0.13, wood);
        blocks.push([x - 0.87, x + 0.87, z - 0.87, z + 0.87, 0, 1.2]);
        cyl(x, 1.24, z, 0.11, 0.2, trim);
        for (const dx of [-1.35, 1.35]) {
          cyl(x + dx, 0.32, z, 0.14, 0.64, gold);
          cyl(x + dx, 0.62, z, 0.38, 0.12, wood);
          blocks.push([
            x + dx - 0.38,
            x + dx + 0.38,
            z - 0.38,
            z + 0.38,
            0,
            0.7,
          ]);
        }
      }
    else
      for (let j = 0; j < 3; j++) {
        box(A - 3, 1 + j * 0.7, hallMid + 2.8, 4, 0.14, 0.6, wood, true);
        for (let k = 0; k < 8; k++)
          box(
            A - 4.6 + k * 0.42,
            1.3 + j * 0.7,
            hallMid + 2.8,
            0.22,
            0.43,
            0.3,
            rooms[k][1],
          );
      }
  }
  for (let j = 0; j < 64; j++) {
    const a = (j * Math.PI) / 32,
      b = ((j + 1) * Math.PI) / 32;
    for (const h of [H + 0.45, H + 1.1])
      rod(
        v(D.openingRadius * Math.cos(a), h, D.openingRadius * Math.sin(a)),
        v(D.openingRadius * Math.cos(b), h, D.openingRadius * Math.sin(b)),
        0.055,
        gold,
      );
    if (j % 2 === 0)
      cyl(
        D.openingRadius * Math.cos(a),
        H + 0.55,
        D.openingRadius * Math.sin(a),
        0.07,
        1.1,
        gold,
      );
  }
  function column(x: number, z: number) {
    cyl(x, D.corniceHeight / 2, z, 0.53, D.corniceHeight, trim);
    for (const h of [0.22, H - 0.25, D.corniceHeight - 0.3]) {
      cyl(x, h, z, 0.67, 0.4, stone);
      cyl(x, h + 0.23, z, 0.59, 0.08, gold);
    }
    blocks.push([x - 0.67, x + 0.67, z - 0.67, z + 0.67, 0, D.corniceHeight]);
  }
  // A high clerestory and radial glazed roof.
  for (let j = 0; j < 16; j++) {
    const a = (j * Math.PI) / 8,
      b = ((j + 1) * Math.PI) / 8;
    const p = v(
        (A - 1.5) * Math.cos(a),
        D.corniceHeight,
        (A - 1.5) * Math.sin(a),
      ),
      q = v((A - 1.5) * Math.cos(b), D.corniceHeight, (A - 1.5) * Math.sin(b));
    if (j % 4 !== 0) column(p.x, p.z);
    rod(p, q, 0.23, trim);
    rod(p, v(0, D.corniceHeight + D.roofRise, 0), 0.095, gold);
    const arch = new T.TorusGeometry(p.distanceTo(q) / 2, 0.18, 8, 30, Math.PI);
    const m = mesh(
      arch,
      trim,
      (p.x + q.x) / 2,
      D.corniceHeight - p.distanceTo(q) / 2,
      (p.z + q.z) / 2,
    );
    m.rotation.y = -Math.atan2(q.z - p.z, q.x - p.x);
  }
  const glass = new T.Mesh(
    new T.ConeGeometry(A - 1.5, D.roofRise, 64, 1, true),
    glazing(), 
  );
  glass.position.y = D.corniceHeight + D.roofRise / 2;
  scene.add(glass);
  for(const fraction of [.35,.68]){
    const radius=(A-1.5)*fraction;
    const height=D.corniceHeight+D.roofRise*(1-fraction)-.055;
    for(let i=0;i<48;i++){
      const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
      rod(v(Math.cos(a)*radius,height,Math.sin(a)*radius),v(Math.cos(b)*radius,height,Math.sin(b)*radius),.042,gold);
    }
  }
  cyl(0, 0.16, 0, D.planterRadius, 0.32, trim);
  cyl(0, 0.34, 0, D.planterRadius - 0.25, 0.22, "#7d8957");
  const bark = document.createElement("canvas");
  bark.width = 256;
  bark.height = 512;
  const bk = bark.getContext("2d")!;
  bk.fillStyle = "#ecddc4";
  bk.fillRect(0, 0, 256, 512);
  for (let j = 0; j < 170; j++) {
    const x = rand() * 270 - 7;
    bk.strokeStyle = j % 2 ? "rgba(60,39,25,.27)" : "rgba(255,237,206,.5)";
    bk.lineWidth = rand() * 3 + 0.5;
    bk.beginPath();
    bk.moveTo(x, 0);
    bk.bezierCurveTo(x - 18, 150, x + 20, 340, x, 512);
    bk.stroke();
  }
  const bt = new T.CanvasTexture(bark);
  bt.colorSpace = T.SRGBColorSpace;
  mat("#73533b").map = bt;
  mat("#73533b").bumpMap = bt;
  mat("#73533b").bumpScale = 0.075;
  const leafMats = [
    "#77974d",
    "#a3b768",
    "#627e43",
    "#bcc57c",
    "#8ca254",
    "#d0bf70",
  ];
  const leaves: T.Matrix4[][] = leafMats.map(() => []);
  const dummy = new T.Object3D();
  function foliage(x: number, y: number, z: number, r: number) {
    for (let k = 0; k < 170; k++) {
      const a = rand() * 6.283,
        t = rand() * 2 - 1,
        rad = Math.cbrt(rand()) * r;
      dummy.position.set(
        x + Math.cos(a) * Math.sqrt(1 - t * t) * rad,
        y + t * rad * 0.58,
        z + Math.sin(a) * Math.sqrt(1 - t * t) * rad,
      );
      dummy.scale.set(
        0.22 + rand() * 0.45,
        0.07 + rand() * 0.18,
        0.18 + rand() * 0.31,
      );
      dummy.rotation.set(rand(), rand() * 6, rand() * 0.4);
      dummy.updateMatrix();
      leaves[Math.floor(rand() * 6)].push(dummy.matrix.clone());
    }
  }
  function branch(
    p: T.Vector3,
    dir: T.Vector3,
    len: number,
    r: number,
    depth: number,
  ) {
    const end = p.clone().addScaledVector(dir, len);
    rod(p, end, r, "#73533b", 0.69);
    if (!depth) {
      foliage(end.x, end.y, end.z, 1.7);
      return;
    }
    for (let i = 0; i < 3; i++) {
      const a = rand() * 6.283;
      branch(
        end,
        dir
          .clone()
          .multiplyScalar(0.65)
          .add(v(Math.cos(a) * 0.78, 0.12 + rand() * 0.35, Math.sin(a) * 0.78))
          .normalize(),
        len * 0.64,
        r * 0.59,
        depth - 1,
      );
    }
  }
  rod(v(0, 0.4, 0), v(0.3, 4.5, -0.15), 1.28, "#73533b", 0.71);
  for (let i = 0; i < 9; i++) {
    const a = (i * 6.283) / 9;
    const root = v(
      Math.cos(a) * (D.planterRadius - 0.8),
      0.48,
      Math.sin(a) * (D.planterRadius - 0.8),
    );
    const knuckle = v(
      Math.cos(a) * 2.7,
      0.83 + rand() * 0.35,
      Math.sin(a) * 2.7,
    );
    rod(v(0.12, 1.95, 0), knuckle, 0.72, "#73533b", 0.63);
    rod(knuckle, root, 0.46, "#73533b", 0.21);
    rod(
      v(
        Math.cos(a) * (D.planterRadius - 0.65),
        0.4,
        Math.sin(a) * (D.planterRadius - 0.65),
      ),
      v(0.1, 2, 0),
      0.12,
      "#73533b",
      4,
    );
    branch(
      v(0.25, 3.4 + rand() * 1.4, 0),
      v(
        0.65 * Math.cos(a),
        0.85 + rand() * 0.55,
        0.65 * Math.sin(a),
      ).normalize(),
      5.7,
      0.55,
      2,
    );
  }
  const canopy = leaves.map((arr, i) => {
    const m = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 0),
      mat(leafMats[i]),
      arr.length,
    );
    arr.forEach((a, j) => m.setMatrixAt(j, a));
    scene.add(m);
    return m;
  });
  // Stone inlay rings and sunlight on the marble.
  for (const r of [
    D.planterRadius + 0.24,
    D.planterRadius + 0.55,
    D.openingRadius - 0.15,
    A - 3.2,
    A - 3,
  ]) {
    const m = mesh(new T.RingGeometry(r, r + 0.045, 120), gold, 0, 0.011, 0);
    m.rotation.x = -Math.PI / 2;
  }
  function artPanel(
    i: number,
    j: number,
    x: number,
    y: number,
    z: number,
    side: number,
  ) {
    const ca = document.createElement("canvas");
    ca.width = 384;
    ca.height = 440;
    const c = ca.getContext("2d")!;
    c.fillStyle = ["#e7d6ae", "#e3c1a0", "#d1cdb6"][j];
    c.fillRect(0, 0, 384, 440);
    c.fillStyle = "#f9e5ac";
    c.beginPath();
    c.arc(80 + rand() * 220, 85, 42, 0, 7);
    c.fill();
    for (let l = 0; l < 6; l++) {
      c.fillStyle = [rooms[i][1], "#b59c77", "#798475", "#4f6560"][l % 4];
      c.beginPath();
      c.moveTo(0, 440);
      for (let k = 0; k <= 12; k++)
        c.lineTo(
          k * 32,
          170 + l * 32 + Math.sin(k * 0.4 + i + j + l) * 38 + rand() * 15,
        );
      c.lineTo(384, 440);
      c.fill();
    }
    if ([0, 3, 4, 5, 6, 8, 9, 10, 11].includes(i)) {
      const dark = i === 4 || i === 9;
      c.fillStyle = dark ? "#172535" : "#eee4ce";
      c.fillRect(0, 0, 384, 440);
      if (dark || i === 8) {
        for (let line = 0; line < (dark ? 10 : 68); line++) {
          c.strokeStyle = dark
            ? ["#83c4bd", "#b0a4c7", "#e3c387"][line % 3]
            : "#615e58";
          c.lineWidth = dark ? 1.8 : 0.8;
          c.beginPath();
          for (let u = 0; u <= 384; u += 8) {
            const h =
              45 +
              line * (dark ? 36 : 5) +
              Math.sin(u / 75 + j + line * 0.06) * 34 +
              Math.cos(u / 42 + line * 0.04) * 12;
            if (u === 0) c.moveTo(u, h);
            else c.lineTo(u, h);
          }
          c.stroke();
        }
      } else {
        c.save();
        c.translate(192, 220);
        c.rotate((j - 1) * 0.14);
        for (let k = 0; k < 8; k++) {
          c.fillStyle = [rooms[i][1], "#a75236", "#53665b", "#c9a866"][k % 4];
          const x = rand() * 190 - 95,
            y = rand() * 210 - 105;
          if ((i + k) % 3 === 0) {
            c.beginPath();
            c.arc(x, y, 24 + rand() * 49, 0, Math.PI * 2);
            c.fill();
          } else c.fillRect(x - 30, y - 28, 26 + rand() * 75, 40 + rand() * 95);
        }
        c.restore();
      }
    } else if (i === 7) {
      const pixels = c.getImageData(0, 0, 384, 440);
      for (let n = 0; n < pixels.data.length; n += 4) {
        const g =
          pixels.data[n] * 0.3 +
          pixels.data[n + 1] * 0.59 +
          pixels.data[n + 2] * 0.11 +
          rand() * 10 -
          5;
        pixels.data[n] = g * 0.96;
        pixels.data[n + 1] = g;
        pixels.data[n + 2] = g * 1.02;
      }
      c.putImageData(pixels, 0, 0);
    }
    const tex = new T.CanvasTexture(ca);
    tex.colorSpace = T.SRGBColorSpace;
    box(x, y, z, 0.16, 3.45, 3.02, gold);
    const m = new T.Mesh(
      new T.PlaneGeometry(2.82, 3.25),
      new T.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: "#ffffff",
        emissiveIntensity: galleryLighting.artworkFill,
        roughness: 0.84,
      }),
    );
    m.position.set(x - side * 0.1, y, z);
    m.rotation.y = (-side * Math.PI) / 2;
    scene.add(m);
    return m;
  }
  rooms.forEach(([name, color, title, label], i) => {
    const { x: roomX, y, z: roomZ, side } = roomPosition(i),
      w = D.galleryWidth,
      depth = D.galleryDepth;
    const wallH = H - 0.4,
      wallY = y + wallH / 2;
    box(roomX, y - 0.2, roomZ, depth, 0.4, w, stone);
    finishBox(
      box(roomX, wallY, roomZ - w / 2, depth, wallH, 0.28, color, true),
      galleryFinishes[i],
    );
    if (i % 3 === 2)
      finishBox(
        box(roomX, wallY, roomZ + w / 2, depth, wallH, 0.28, color, true),
        galleryFinishes[i],
      );
    finishBox(
      box(side * outerWall, wallY, roomZ, 0.35, wallH, w, color, true),
      galleryFinishes[i],
    );
    if (i === 0 || i === 2 || i === 3) {
      const base = i === 0 ? "#bd9969" : i === 2 ? "#493329" : "#b4b3a5";
      if (i === 2) {
        mat(base).map = grain;
        mat(base).bumpMap = grain;
      }
      finishBox(
        box(roomX, y + 0.58, roomZ - w / 2 + 0.19, depth, 1.14, 0.12, base),
        mat(base),
      );
      if (i === 0)
        for (let k = 0; k < 11; k++) {
          const px = roomX + (k - 5) * 2.8;
          box(px, y + 1.48, roomZ - w / 2 + 0.182, 2.15, 0.12, 0.09, base);
          box(px, y + 1.29, roomZ - w / 2 + 0.187, 0.31, 0.24, 0.09, base);
        }
      if (i === 3)
        box(roomX, y + 1.14, roomZ - w / 2 + 0.25, depth, 0.06, 0.08, gold);
    }
    for (const offset of [-1, 1]) {
      const px = side * (A + 1.35),
        pz = roomZ + offset * (w / 2 - 1.4);
      box(px, y + 0.29, pz, 1, 0.58, 0.9, trim, true);
      for (let k = 0; k < 5; k++)
        mesh(
          orb,
          ["#557549", "#819b57"][k % 2],
          px + 0.2 * Math.cos(k * 2.4),
          y + 0.76 + 0.07 * k,
          pz + 0.19 * Math.sin(k * 2.4),
          0.27,
          0.32,
          0.24,
        );
    }
    box(roomX, y + H - 0.36, roomZ, depth, 0.32, w, trim);
    const cheek = (w - D.galleryDoor) / 2;
    for (const edge of [-1, 1]) {
      box(
        side * A,
        wallY,
        roomZ + (edge * (w - cheek)) / 2,
        0.45,
        wallH,
        cheek,
        trim,
        true,
      );
      // Shallow display alcoves flank the triptych at the end of each room.
      box(
        side * (outerWall - 1.1),
        wallY,
        roomZ + edge * (w / 2 - 0.9),
        2.2,
        wallH,
        0.38,
        trim,
        true,
      );
      const cx = side * (A + depth * 0.73),
        cz = roomZ + edge * (w / 2 - 1.5);
      cyl(cx, wallY, cz, 0.34, wallH, trim);
      cyl(cx, y + 0.18, cz, 0.55, 0.36, stone);
      blocks.push([cx - 0.55, cx + 0.55, cz - 0.55, cz + 0.55, y, y + wallH]);
    }
    finishBox(
      box(side * A, y + 0.009, roomZ, 1.12, 0.018, D.galleryDoor - 0.14, stone),
      pathFinish,
    );
    const doorTop = wallH - 1;
    box(side * A, y + doorTop + 0.5, roomZ, 0.48, 1, D.galleryDoor, trim);
    sign(
      name,
      side * (A - 0.26),
      y + doorTop + 0.46,
      roomZ,
      (-side * Math.PI) / 2,
      5.5,
    );
    const layout = galleryLayouts[i];
    const position = (depthFraction: number, offset: number) =>
      [side * (A + depth * depthFraction), roomZ + w * offset] as const;
    for (const [u, offset, length, width, kind] of layout.displays) {
      const [px, pz] = position(u, offset);
      const height = { bench: 0.48, case: 0.88, plinth: 0.76, screen: 0.7 }[
        kind
      ];
      box(
        px,
        y + height / 2,
        pz,
        length,
        height,
        width,
        kind === "bench" ? wood : stone,
        true,
      );
      if (kind === "bench") continue;
      if (kind === "screen") {
        box(px, y + 1.45, pz, 0.22, 1.5, width, "#293b48", true);
        box(
          px - side * 0.12,
          y + 1.47,
          pz,
          0.032,
          1.15,
          width * 0.82,
          "#6899ae",
        );
      } else {
        for (let study = 0; study < 3; study++) {
          const form = kind === "case" ? orb : new T.OctahedronGeometry(0.62);
          mesh(
            form,
            study === 1 ? gold : color,
            px + (study - 1) * length * 0.29,
            y + height + 0.36,
            pz,
            0.41,
            0.39 + study * 0.13,
            0.41,
          );
        }
        if (kind === "case") {
          box(px, y + height + 0.045, pz, length, 0.09, width, wood);
          for (const edge of [-1, 1])
            box(
              px,
              y + height + 0.55,
              pz + edge * (width / 2 - 0.06),
              length,
              0.045,
              0.045,
              gold,
            );
        }
      }
    }
    for (let j = 0; j < 3; j++) {
      const [u, offset] = layout.studies[j];
      const [px, pz] = position(u, offset);
      if (u < 0.95) {
        box(px + side * 0.24, y + 2.25, pz, 0.42, 4.5, 3.55, trim, true);
        box(px + side * 0.25, y + 0.12, pz, 0.95, 0.24, 3.75, stone, true);
      }
      const m = artPanel(i, j, px, y + 2.6, pz, side);
      exhibits.push({
        p: m.position.clone(),
        room: name,
        roomIndex: i,
        title: title + " · Study " + ["I", "II", "III"][j],
        label,
        art: m,
      });
    }
    const [x, z] = position(...layout.centerpiece);
    box(x, y + 0.42, z, 3.1, 0.84, 3.1, trim, true);
    const forms = [
      new T.LatheGeometry(
        [
          new T.Vector2(0.35, 0),
          new T.Vector2(1, 0.7),
          new T.Vector2(0.65, 1.5),
          new T.Vector2(0.52, 1.8),
        ],
        40,
      ),
      new T.TorusKnotGeometry(0.7, 0.23, 80, 12),
      new T.OctahedronGeometry(1.2),
      new T.TorusGeometry(0.95, 0.24, 12, 48),
    ];
    const m = mesh(forms[i % 4], color, x, y + (i % 4 === 0 ? 0.85 : 2.15), z);
    m.rotation.z = i % 4 === 0 ? 0 : 0.25;
    sign(title, x, y + 0.54, z + 1.56, 0, 2.7);
    exhibits.push({
      p: v(x, y + 1.8, z),
      title,
      label,
      room: name,
      roomIndex: i,
      art: m,
    });
  });
  const pathX = A * 0.57,
    poolX = pathX * 0.47,
    poolDepth = D.gardenLength * 0.49;
  const nearPath = -A - 3,
    farPath = gardenEnd + 4.2;
  box(0, -0.18, courtZ, 2 * A, 0.36, D.gardenLength, "#a7b581");
  for (const z of [nearPath, farPath])
    finishBox(box(0, 0.015, z, 2 * pathX + 3, 0.05, 3, trim), pathFinish);
  box(0, 0.018, (-A + nearPath) / 2, 4, 0.055, -A - nearPath, trim);
  box(0, 0.018, courtZ, 3, 0.055, D.gardenLength, trim);
  for (const side of [-1, 1]) {
    finishBox(
      box(
        side * pathX,
        0.015,
        (nearPath + farPath) / 2,
        3,
        0.05,
        nearPath - farPath,
        trim,
      ),
      pathFinish,
    );
    finishBox(
      box(side * poolX, 0.075, courtZ, 6.4, 0.15, poolDepth, trim, true),
      poolFinish,
    );
    box(side * poolX, 0.16, courtZ, 6, 0.1, poolDepth - 0.4, "#83b4aa");
    cyl(side * poolX, 0.42, courtZ, 1.75, 0.68, stone);
    mesh(
      side < 0
        ? new T.TorusGeometry(2, 0.44, 16, 60)
        : new T.OctahedronGeometry(2.4),
      trim,
      side * poolX,
      3.05,
      courtZ,
    );
  }
  box(0, 0.04, gardenEnd + 2.35, 2 * A, 0.08, 4.7, stone);
  rail(-A + 0.3, gardenEnd + 0.3, A - 0.3, gardenEnd + 0.3, 0);
  for (const side of [-1, 1])
    rail(side * (A - 0.3), gardenEnd + 0.3, side * (A - 0.3), -A, 0);
  const water = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 v;uniform float clock;void main(){float wave=sin(v.y*83.+sin(v.x*14.+clock*.4)*2.+clock*.7);float shimmer=smoothstep(.87,1.,wave)*(.1+.22*pow(v.y,2.));gl_FragColor=vec4(mix(vec3(.27,.49,.46),vec3(.85,.86,.65),v.y*.6+shimmer),1.);}",
  });
  for (const side of [-1, 1]) {
    const surface = new T.Mesh(new T.PlaneGeometry(6, poolDepth - 0.4), water);
    surface.rotation.x = -Math.PI / 2;
    surface.position.set(side * poolX, 0.215, courtZ);
    scene.add(surface);
  }
  // Shallow reflecting basins sit between the roots, inside the planter rim.
  for (const side of [-1, 1]) {
    const basin = cyl(
      side * D.planterRadius * 0.61,
      0.45,
      0.7,
      1.25,
      0.12,
      stone,
    );
    basin.scale.z *= 0.66;
    const surface = new T.Mesh(new T.CircleGeometry(1.11, 36), water);
    surface.rotation.x = -Math.PI / 2;
    surface.scale.y = 0.65;
    surface.position.set(basin.position.x, 0.518, basin.position.z);
    scene.add(surface);
  }

  const cloudMaterial=new T.MeshBasicMaterial({
    color:"#cadbea",transparent:true,opacity:.73,depthWrite:false,
  });
  cloudMaterial.onBeforeCompile=(shader)=>{
    shader.vertexShader="varying vec3 cloudView; varying vec3 cloudNormal;\n"+shader.vertexShader.replace(
      "#include <project_vertex>",
      "#include <project_vertex>\ncloudView=-mvPosition.xyz; cloudNormal=normalize(normalMatrix*normal);"
    );
    shader.fragmentShader="varying vec3 cloudView; varying vec3 cloudNormal;\n"+shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "diffuseColor.a *= smoothstep(.06,.85,abs(dot(normalize(cloudView),normalize(cloudNormal))));\n#include <opaque_fragment>"
    );
  };
  const clouds: T.Mesh[] = [];
  for (let j = 0; j < 120; j++) {
    const a = rand() * 6.28,
      r = Math.max(outerWall, -gardenEnd) + 16 + rand() * 90;
    clouds.push(
      mesh(
        orb,
        "#fff1d4",
        Math.cos(a) * r,
        -8 + rand() * 9,
        Math.sin(a) * r,
        4 + rand() * 10,
        1 + rand() * 2,
        5 + rand() * 8,
      ),
    );
    if (j % 12 === 0) {
      mesh(
        new T.ConeGeometry(5, 9, 8),
        wood,
        Math.cos(a) * r,
        1,
        Math.sin(a) * r,
      ).rotation.z = Math.PI;
      mesh(orb, green, Math.cos(a) * r, 5, Math.sin(a) * r, 5, 0.8, 5);
    }
  }
  clouds.forEach(cloud=>cloud.material=cloudMaterial);
  const sky = new T.Mesh(
    new T.SphereGeometry(190, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        horizon: { value: new T.Color() },
        zenith: { value: new T.Color() },
        lightColor: { value: new T.Color() },
        lightDirection: { value: new T.Vector3() },
        night: { value: 0 },
      },
      vertexShader:
        "varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `
        varying vec3 p;
        uniform vec3 horizon, zenith, lightColor, lightDirection;
        uniform float night;
        void main(){
          vec3 d=normalize(p);
          vec3 color=mix(horizon,zenith,smoothstep(-.08,.7,d.y));
          float disc=max(dot(d,lightDirection),0.);
          color+=lightColor*(pow(disc,70.)*.32+smoothstep(.9985,.999,disc));
          vec2 cell=d.xz/(max(d.y,0.)+.35)*125.;
          float seed=fract(sin(dot(floor(cell),vec2(127.1,311.7)))*43758.5453);
          float star=(1.-smoothstep(.04,.17,length(fract(cell)-.5)))*step(.976,seed);
          color+=star*night*smoothstep(.06,.25,d.y)*.8;
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  scene.add(sky);
  scene.background = new T.Color("#ecd5b3");
  const fog = new T.FogExp2("#f5dcb9", 0.012);
  scene.fog = fog;
  const ambient = new T.HemisphereLight("#fff1d6", "#ccae8b", 2.1);
  scene.add(ambient);
  const sun = new T.DirectionalLight("#ffdc9e", 2.4);
  sun.position.set(-35, 52, -28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -outerWall,
    right: outerWall,
    top: -gardenEnd,
    bottom: gardenEnd,
    far: 160,
  });
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00012;
  scene.add(sun);
  const lamps: T.PointLight[] = [];
  for (const side of [-1, 1]) {
    for (const z of [-11, 11]) {
      const lamp = new T.PointLight("#ffd39b", 0, 28, 2);
      lamp.position.set(side * (A - 5), H + 2.5, z);
      scene.add(lamp);
      lamps.push(lamp);
    }
    const uplift = new T.PointLight("#ffc580", 0, 23, 2);
    uplift.position.set(side * D.planterRadius, 1.2, 3);
    scene.add(uplift);
    lamps.push(uplift);
  }
  const stairFill = new T.PointLight("#fff0d7", 0, 29, 2);
  stairFill.position.set(0, H + 4, stairTop + 4);
  scene.add(stairFill);
  // Reuse two unshadowed fixtures in the current gallery to keep the light count fixed.
  const artworkLight = new T.SpotLight(
    galleryLighting.artworkColor,
    0,
    20,
    0.67,
    0.8,
    2,
  );
  const seatingLight = new T.PointLight(galleryLighting.seatingColor, 0, 8, 2);
  scene.add(artworkLight, artworkLight.target, seatingLight);
  const galleryFixtures = galleryLayouts.map((layout, i) => {
    const { side, y, z } = roomPosition(i);
    const [depth, offset] = layout.centerpiece;
    const bench = layout.displays.find((display) => display[4] === "bench");
    const seatDepth = bench?.[0] ?? 0.24,
      seatOffset = bench?.[1] ?? 0.29;
    return {
      artwork: v(
        side * (A + D.galleryDepth * depth),
        y + 1.55,
        z + offset * D.galleryWidth,
      ),
      fixture: v(
        side * (A + D.galleryDepth * depth - 4),
        y + 5.8,
        z + offset * D.galleryWidth,
      ),
      seating: v(
        side * (A + D.galleryDepth * seatDepth),
        y + 2.6,
        z + seatOffset * D.galleryWidth,
      ),
    };
  });
  function lightGallery(position: T.Vector3) {
    const enter = T.MathUtils.smoothstep(Math.abs(position.x), A - 0.2, A + 2);
    artworkLight.intensity = galleryLighting.artworkIntensity * enter;
    seatingLight.intensity = galleryLighting.seatingIntensity * enter;
    if (enter === 0) return;
    const row = T.MathUtils.clamp(
      Math.round(position.z / D.galleryWidth) + 1,
      0,
      2,
    );
    const index =
      (position.y > H - 0.28 ? 6 : 0) + (position.x > 0 ? 3 : 0) + row;
    const fixtures = galleryFixtures[index];
    artworkLight.position.copy(fixtures.fixture);
    artworkLight.target.position.copy(fixtures.artwork);
    seatingLight.position.copy(fixtures.seating);
  }
  // Soft contact shade beneath tree and diagonal bands cast by the clerestory.
  const ca = document.createElement("canvas");
  ca.width = ca.height = 128;
  const c = ca.getContext("2d")!,
    gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(66,55,28,.32)");
  gr.addColorStop(1, "rgba(66,55,28,0)");
  c.fillStyle = gr;
  c.fillRect(0, 0, 128, 128);
  const shade = new T.Mesh(
    new T.PlaneGeometry(18, 16),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(ca),
      transparent: true,
      depthWrite: false,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.set(1, 0.016, 1);
  scene.add(shade);
  rail(-A, -A + 0.08, A, -A + 0.08, H);
  for (let j = 0; j < 10; j++) {
    const x = (j % 2 ? 1 : -1) * (A - 2 - rand() * 3),
      z = -A - 2 - rand() * (D.gardenLength - 8);
    cyl(x, 0.65, z, 0.15, 1.3, wood);
    mesh(orb, leafMats[j % 6], x, 1.6, z, 1.3, 0.9, 1.3);
    blocks.push([x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 2]);
  }
  // Hang fine strands of vegetation beneath the clerestory.
  for (let j = 0; j < 28; j++) {
    const a = rand() * 6.283,
      x = (A - 1.8) * Math.cos(a),
      z = (A - 1.8) * Math.sin(a),
      h = 1 + rand() * 2.6;
    cyl(x, D.corniceHeight - h / 2, z, 0.025, h, green);
    for (let k = 0; k < 7; k++)
      mesh(
        orb,
        leafMats[k % 6],
        x + 0.11 * Math.sin(k),
        D.corniceHeight - (h * k) / 7,
        z + 0.1 * Math.cos(k),
        0.16,
        0.22,
        0.09,
      );
  }
  // Batch fixed architecture and furnishings by material.
  // Keep all the new planting inside the existing root bed.
  const bloomColors = ["#d5aec4", "#ead7a7", "#c9bbdf"];
  for (let i = 0; i < 90; i++) {
    const a = rand() * Math.PI * 2,
      r = D.planterRadius * (0.47 + rand() * 0.46);
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const size = 0.21 + rand() * 0.4;
    mesh(
      orb,
      leafMats[i % leafMats.length],
      x,
      0.48,
      z,
      size,
      size * 0.68,
      size,
    );
    if (i % 3 === 0) {
      mesh(orb, stone, x, 0.43, z, 0.47, 0.23, 0.34);
      for (let j = 0; j < 4; j++)
        mesh(
          orb,
          bloomColors[(i / 3) % 3],
          x + (rand() - 0.5) * 0.64,
          0.61 + rand() * 0.24,
          z + (rand() - 0.5) * 0.61,
          0.095,
          0.07,
          0.095,
        );
    }
  }
  const lantern = new T.MeshStandardMaterial({
    color: "#ffe5af",
    emissive: "#ffc683",
    emissiveIntensity: 1.4,
  });
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      r = D.planterRadius - 0.25;
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    cyl(x, 0.4, z, 0.15, 0.2, gold);
    const glow = cyl(x, 0.58, z, 0.095, 0.23, trim);
    glow.material = lantern;
    cyl(x, 0.72, z, 0.14, 0.06, gold);
  }
  // Lit fascia and planted gallery fronts give the upper level a warmer edge.
  for (const side of [-1, 1]) {
    for (const row of [-1, 0, 1]) {
      const z = row * D.galleryWidth;
      box(
        side * (A - 0.29),
        H - 0.46,
        z,
        0.23,
        0.16,
        D.galleryWidth - 0.48,
        gold,
      );
      for (const offset of [-5.4, 5.4]) {
        const x = side * (A - 0.66),
          plantZ = z + offset;
        if (Math.abs(plantZ) + 1.2 > A) continue;
        box(x, H + 0.23, plantZ, 0.7, 0.46, 2.2, stone, true);
        for (let j = 0; j < 7; j++)
          mesh(
            orb,
            leafMats[j % 6],
            x + (rand() - 0.5) * 0.48,
            H + 0.68 + rand() * 0.21,
            plantZ + (j - 3) * 0.27,
            0.36,
            0.34,
            0.34,
          );
      }
    }
  }
  for (const side of [-1, 1]) {
    box(side * (A - 2.3), H + 0.47, 5.8, 1, 0.15, 3.2, wood, true);
    for (const dz of [-1.19, 1.19])
      box(side * (A - 2.3), H + 0.23, 5.8 + dz, 0.82, 0.46, 0.19, gold, true);
  }
  const planting = addPlanting(scene);
  const dappleCanvas = document.createElement("canvas");
  dappleCanvas.width = dappleCanvas.height = 256;
  const dappleContext = dappleCanvas.getContext("2d")!;
  for (let i = 0; i < 250; i++) {
    const angle = rand() * Math.PI * 2,
      r = Math.sqrt(rand()) * 113;
    const x = 128 + Math.cos(angle) * r,
      z = 128 + Math.sin(angle) * r;
    const size = 2 + rand() * 8;
    const spot = dappleContext.createRadialGradient(x, z, 0, x, z, size);
    spot.addColorStop(
      0,
      i % 3 === 0 ? "rgba(255,227,152,.42)" : "rgba(68,91,47,.28)",
    );
    spot.addColorStop(1, "rgba(160,158,100,0)");
    dappleContext.fillStyle = spot;
    dappleContext.fillRect(x - size, z - size, size * 2, size * 2);
  }
  const dappleTexture = new T.CanvasTexture(dappleCanvas);
  dappleTexture.colorSpace = T.SRGBColorSpace;
  const dapple = new T.Mesh(
    new T.PlaneGeometry(32, 32),
    new T.MeshBasicMaterial({
      map: dappleTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    }),
  );
  dapple.rotation.x = -Math.PI / 2;
  dapple.position.set(1, 0.031, 0);
  scene.add(dapple);
  const visitors = addVisitors(scene);
  const animated = new Set<T.Object3D>([
    ...visitors.meshes,
    ...planting.meshes,
    ...canopy,
    ...clouds,
    ...exhibits.map((e) => e.art),
  ]);
  const groups = new Map<T.Material, T.Mesh[]>();
  for (const obj of [...scene.children]) {
    if (
      !(obj instanceof T.Mesh) ||
      animated.has(obj) ||
      Array.isArray(obj.material) ||
      obj.material.transparent
    )
      continue;
    const list = groups.get(obj.material) ?? [];
    list.push(obj);
    groups.set(obj.material, list);
  }
  for (const [material, items] of groups) {
    if (items.length < 2) continue;
    const geo = items.map((m) => {
      m.updateMatrix();
      const g = m.geometry.index
        ? m.geometry.toNonIndexed()
        : m.geometry.clone();
      return g.applyMatrix4(m.matrix);
    });
    const merged = mergeGeometries(geo);
    if (merged) {
      scene.remove(...items);
      scene.add(new T.Mesh(merged, material));
    }
    geo.forEach((g) => g.dispose());
  }
  for (const object of scene.children) {
    if (
      object instanceof T.Mesh &&
      object !== sky &&
      !visitors.meshes.some((visitorMesh) => visitorMesh === object) &&
      !planting.meshes.some((plantMesh) => plantMesh === object) &&
      !clouds.includes(object) &&
      !object.material.transparent
    ) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  }
  const starField = new T.Group();
  for (let i = 0; i < 25; i++) {
    const star = new T.Mesh(orb, new T.MeshBasicMaterial({ color: "#ffeca4" }));
    star.position.set(
      outerWall - 0.42,
      1.2 + rand() * 2.7,
      (rand() - 0.5) * 9.4,
    );
    star.scale.setScalar(0.026 + rand() * 0.05);
    starField.add(star);
  }
  starField.visible = false;
  scene.add(starField);
  const ribbons = new T.Group();
  for (let n = 0; n < 3; n++) {
    const points = Array.from({ length: 40 }, (_, k) => {
      const a = (k / 39) * Math.PI * 2;
      return v(
        2.2 * Math.cos(a),
        Math.sin(a * 2 + n) * 0.65 + n * 0.48,
        1.85 * Math.sin(a),
      );
    });
    ribbons.add(
      new T.Mesh(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(points, true),
          72,
          0.055,
          6,
          true,
        ),
        new T.MeshBasicMaterial({
          color: ["#c2e7dd", "#e6c0ff", "#f8dda0"][n],
        }),
      ),
    );
  }
  const immersive = roomPosition(9);
  ribbons.position.set(
    immersive.side * (A + D.galleryDepth * galleryLayouts[9].centerpiece[0]),
    immersive.y + 2,
    immersive.z,
  );
  scene.add(ribbons);
  const updateBirds=addSkyBirds(scene);
  return {
    setLighting(mode: LightingMode) {
      const preset = lightingPresets[mode],
        night = mode === "Night";
      sun.position.set(...preset.direction);
      sun.color.setHex(preset.sun);
      sun.intensity = preset.direct;
      ambient.color.setHex(night ? 0xa8c1fa : 0xfff1dc);
      ambient.groundColor.setHex(night ? 0xa89790 : 0xccae8b);
      ambient.intensity = preset.ambient;
      fog.color.setHex(preset.fog);
      cloudMaterial.color.setHex(preset.cloud);
      glass.material.uniforms.tint.value.setHex(preset.cloud);
      vault.material.uniforms.tint.value.setHex(preset.cloud);
      sky.material.uniforms.horizon.value.setHex(preset.horizon);
      sky.material.uniforms.zenith.value.setHex(preset.zenith);
      sky.material.uniforms.lightColor.value.setHex(preset.sun);
      sky.material.uniforms.lightDirection.value.copy(sun.position).normalize();
      sky.material.uniforms.night.value = Number(night);
      lamps.forEach((lamp) => (lamp.intensity = preset.lamps));
      stairFill.intensity = night ? 180 : 103;
      // Keep the soft dapple aligned with the actual canopy shadow.
      dapple.position.x = (-sun.position.x / sun.position.y) * 4.5;
      dapple.position.z = (-sun.position.z / sun.position.y) * 4.5;
      dapple.visible = !night;
      dapple.material.opacity = mode === "Day" ? 0.29 : 0.43;
    },
    awaken() {
      starField.visible = true;
    },
    blocks,
    exhibits,
    update(t: number, position: T.Vector3) {
      lightGallery(position);
      visitors.update(t);
      updateBirds(t);
      planting.update(t);
      dapple.rotation.z = 0.035 * Math.sin(t * 0.28);
      water.uniforms.clock.value = t;
      canopy.forEach((m, i) => (m.rotation.y = 0.003 * Math.sin(t * 0.55 + i)));
      clouds.forEach((m, i) => (m.position.x += 0.001 * Math.sin(i + 1)));
      ribbons.rotation.y = position.x * 0.15 + t * 0.13;
    },
  };
}
