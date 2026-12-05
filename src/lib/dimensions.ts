// Distances are in metres. The tree is at the origin and north is negative Z.
export const dimensions = {
  atriumHalf: 24,
  openingRadius: 14,
  planterRadius: 6.4,
  floorHeight: 7,
  corniceHeight: 19,
  roofRise: 4.5,
  galleryDepth: 34,
  galleryWidth: 20,
  galleryDoor: 6.4,
  stairRun: 15,
  stairWidth: 6,
  stairOffset: 11.6,
  stairSteps: 42,
  rearLanding: 5,
  gardenLength: 43,
};
const d = dimensions;
export const outerWall = d.atriumHalf + d.galleryDepth;
export const stairTop = d.atriumHalf;
export const stairFoot = stairTop + d.stairRun;
export const southEnd = stairFoot + d.rearLanding;
export const foyerHalf = 8;
export const foyerEnd = southEnd + 13;
export const foyerDoor = { left: -1.5, right: 1.5 };
export const spawnZ = foyerEnd - 2.4;
export const gardenEnd = -d.atriumHalf - d.gardenLength;
export const courtZ = -d.atriumHalf - d.gardenLength / 2;
export const terrace = { end: gardenEnd - 13, run: 6, drop: 1.8 };
export const sculptureVoid = { west: 38, east: 54, north: -27, south: -16 };
export const skyGallery = { west: outerWall, east: outerWall + 8, north: -30, south: 30 };
export const skyDoorways = [{ room: 9, z: -13 }, { room: 11, z: 26 }];
export const gardenWing = { north: -38, south: -1.5 * d.galleryWidth, east: 36, doorX: 30 };
export const sculpturePassageX = 31;
export const stairInner = d.stairOffset - d.stairWidth / 2;
export const stairOuter = d.stairOffset + d.stairWidth / 2;
export function roomPosition(i: number) {
  const side = i % 6 < 3 ? -1 : 1;
  return {
    side,
    x: side * (d.atriumHalf + d.galleryDepth / 2),
    z: ((i % 3) - 1) * d.galleryWidth,
    y: Math.floor(i / 6) * d.floorHeight,
  };
}
export function surfaceHeight(x: number, z: number, current: number) {
  const ax = Math.abs(x);
  if (z < gardenEnd && current < d.floorHeight - 0.28)
    return -terrace.drop * Math.min(1, (gardenEnd - z) / terrace.run);
  if (ax >= stairInner && ax <= stairOuter && z >= stairTop && z <= stairFoot)
    return (d.floorHeight * (stairFoot - z)) / d.stairRun;
  return current >= d.floorHeight - 0.28 ? d.floorHeight : 0;
}
export function insideFloor(x: number, z: number, height: number, r: number) {
  const ax = Math.abs(x),
    upper = height >= d.floorHeight - 0.28;
  const onCore =
    ax <= d.atriumHalf - r &&
    z <= southEnd - r &&
    z >= (upper ? -d.atriumHalf : terrace.end) + r;
  const inWing =
    ax >= d.atriumHalf - r &&
    ax <= outerWall - r &&
    Math.abs(z) <= 1.5 * d.galleryWidth - r;
  const inFoyer =
    !upper && ax < foyerHalf - r && z >= southEnd - r && z <= foyerEnd - r;
  const inSkyGallery = upper && x >= skyGallery.west - r && x <= skyGallery.east - r &&
    z >= skyGallery.north + r && z <= skyGallery.south - r;
  const onGardenWing = !upper && ax >= d.atriumHalf-r && ax <= gardenWing.east-r &&
    z >= gardenWing.north+r && z <= gardenWing.south+r;
  if (!onCore && !inWing && !inFoyer && !inSkyGallery && !onGardenWing) return false;
  if (upper && x > sculptureVoid.west-r && x < sculptureVoid.east+r &&
    z > sculptureVoid.north-r && z < sculptureVoid.south+r) return false;
  if (upper && z > stairTop && z < stairFoot && ax < stairInner + r)
    return false;
  return Math.hypot(x, z) > (upper ? d.openingRadius : d.planterRadius) + r;
}
