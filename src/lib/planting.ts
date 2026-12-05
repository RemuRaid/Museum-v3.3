import * as T from "three";
import { courtZ, dimensions as D } from "./dimensions";

export function addPlanting(scene: T.Scene) {
  const leaf = new T.BufferGeometry();
  leaf.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [0, 0, 0, -0.24, 0.38, 0, 0, 0.46, 0.11, 0.24, 0.38, 0, 0, 1, 0],
      3,
    ),
  );
  leaf.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]);
  leaf.computeVertexNormals();
  const rock = new T.IcosahedronGeometry(1, 1),
    dummy = new T.Object3D();
  const greens = ["#536c38", "#718348", "#92a65e", "#b7a860", "#375633"];
  type Plant = { matrix: T.Matrix4; color: string };
  const foliage: Plant[] = [],
    stones: Plant[] = [],
    grasses: Plant[][] = [[], [], []];
  let seed = 953;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function place(
    batch: Plant[],
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    color: string,
    tilt = 0,
    yaw = random() * Math.PI * 2,
  ) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(tilt, yaw, 0, "YXZ");
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    batch.push({ matrix: dummy.matrix.clone(), color });
  }
  function fern(x: number, y: number, z: number, size: number) {
    for (let frond = 0; frond < 6; frond++) {
      const a = (frond * Math.PI) / 3 + random() * 0.45;
      for (let j = 1; j <= 7; j++) {
        const t = j / 8,
          r = t * size * 0.86,
          py = y + Math.sin(t * 2.3) * size * 0.57;
        for (const side of [-1, 1])
          place(
            foliage,
            x + Math.sin(a) * r,
            py,
            z + Math.cos(a) * r,
            size * 0.16,
            size * (0.29 - t * 0.17),
            size * 0.24,
            greens[(frond + j) % 3],
            1.25,
            a + side * 0.95,
          );
      }
    }
  }
  // The fern colonies and fallen leaves stay within the limestone rim.
  for (let i = 0; i < 48; i++) {
    const a = i * 2.39996,
      r = D.planterRadius * (0.24 + random() * 0.55);
    fern(Math.cos(a) * r, 0.45, Math.sin(a) * r, 0.4 + random() * 0.64);
  }
  for (let i = 0; i < 340; i++) {
    const a = random() * Math.PI * 2,
      r = Math.sqrt(random()) * (D.planterRadius - 0.4);
    place(
      foliage,
      Math.cos(a) * r,
      0.458,
      Math.sin(a) * r,
      0.23,
      0.12 + random() * 0.19,
      0.13,
      greens[i % 5],
      1.57,
    );
  }
  for (let i = 0; i < 110; i++) {
    const a = i * 2.39996,
      r = 0.9 + random() * 2.3;
    place(
      stones,
      Math.cos(a) * r,
      0.46 + Math.max(0, 2 - r) * 0.29,
      Math.sin(a) * r,
      0.13 + random() * 0.23,
      0.08 + random() * 0.12,
      0.23,
      greens[i % 3],
    );
  }
  // Keep the vine clusters on the open side of the rail.
  for (const angle of [0.29, 0.48, 1.7, 2.7, 3.58, 4.73, 5.7]) {
    for (let strand = 0; strand < 7; strand++) {
      const a = angle + (strand - 3) * 0.018,
        r = D.openingRadius - 0.16,
        length = 0.7 + random() * 1.85;
      for (let j = 0; j < 10; j++)
        place(
          foliage,
          Math.cos(a) * r + 0.1 * Math.sin(j * 0.7),
          D.floorHeight - 0.05 - (j * length) / 10,
          Math.sin(a) * r + 0.12 * Math.cos(j * 0.8),
          0.27,
          0.19 + random() * 0.13,
          0.45,
          greens[(strand + j) % 5],
          2.2,
        );
    }
  }
  // Plant outside the garden loop and leave the north terrace open.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 62; i++) {
      const x = side * (D.atriumHalf * 0.71 + random() * 3.4),
        z = -D.atriumHalf - 3 - random() * (D.gardenLength - 11);
      for (let j = 0; j < 8; j++)
        place(
          grasses[i % 3],
          x + (random() - 0.5) * 0.7,
          0.025,
          z + (random() - 0.5) * 0.7,
          0.16 + random() * 0.15,
          0.35 + random() * 0.92,
          0.68,
          greens[j % 4],
          random() * 0.48,
        );
      if (i % 3 === 0) fern(x, 0.03, z, 0.53);
      if (i % 4 === 0)
        place(
          stones,
          x,
          0.21,
          z,
          0.4 + random() * 0.44,
          0.3,
          0.48,
          i % 8 === 0 ? "#79876a" : "#717568",
        );
      for (let j = 0; j < 4; j++)
        place(
          stones,
          x + (random() - 0.5) * 1.1,
          0.15 + random() * 0.21,
          z + (random() - 0.5) * 0.9,
          0.09,
          0.065,
          0.09,
          j % 2 ? "#e4cbd9" : "#eddb9e",
        );
    }
    for (const offset of [-5, -2, 2, 5])
      fern(
        side * (D.atriumHalf * 0.57 * 0.47 + 3.46),
        0.035,
        courtZ + offset,
        0.43,
      );
  }
  const material = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.94,
  });
  function batch(
    geometry: T.BufferGeometry,
    plants: Plant[],
    finish = material,
  ) {
    const mesh = new T.InstancedMesh(geometry, finish, plants.length);
    plants.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    scene.add(mesh);
    return mesh;
  }
  const wind = { value: 0 };
  const tufts = grasses.map((plants, phase) => {
    const finish = material.clone();
    finish.onBeforeCompile = (shader) => {
      shader.uniforms.gardenWind = wind;
      shader.vertexShader =
        "uniform float gardenWind;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n transformed.x += transformed.y * transformed.y * sin(gardenWind * 1.4 + " +
            (phase * 2.1).toFixed(2) +
            ") * 0.26;",
        );
    };
    finish.customProgramCacheKey = () => String(phase);
    return batch(leaf, plants, finish);
  });
  const drifting = batch(
    leaf,
    Array.from({ length: 12 }, () => ({
      matrix: new T.Matrix4(),
      color: "#b8aa59",
    })),
  );
  drifting.frustumCulled = false;
  const meshes = [
    batch(leaf, foliage),
    batch(rock, stones),
    ...tufts,
    drifting,
  ];
  function update(time: number) {
    wind.value = time;
    for (let i = 0; i < 12; i++) {
      const a = i * 2.39996 + time * 0.12,
        r = 3 + i * 0.65;
      dummy.position.set(
        Math.cos(a) * r,
        0.5 + ((((i * 1.63 - time * 0.55) % 11) + 11) % 11),
        Math.sin(a) * r,
      );
      dummy.rotation.set(time * 0.8 + i, a, time * 0.4);
      dummy.scale.set(0.19, 0.23, 0.24);
      dummy.updateMatrix();
      drifting.setMatrixAt(i, dummy.matrix);
    }
    drifting.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { meshes, update };
}
