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
  stairWidth: 5,
  stairOffset: 12,
  stairSteps: 42,
  rearLanding: 5,
  gardenLength: 31,
};
const d = dimensions;
export const outerWall = d.atriumHalf + d.galleryDepth;
export const stairTop = d.atriumHalf;
export const stairFoot = stairTop + d.stairRun;
export const southEnd = stairFoot + d.rearLanding;
export const liftZ = stairFoot + d.rearLanding / 2;
export const foyerHalf = 8;
export const foyerEnd = southEnd + 13;
export const foyerDoor = { left: 4, right: 7 };
export const spawnZ = foyerEnd - 2.4;
export const gardenEnd = -d.atriumHalf - d.gardenLength;
export const courtZ = -d.atriumHalf - d.gardenLength / 2;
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
    z >= (upper ? -d.atriumHalf : gardenEnd) + r;
  const inWing =
    ax >= d.atriumHalf - r &&
    ax <= outerWall - r &&
    Math.abs(z) <= 1.5 * d.galleryWidth - r;
  const inFoyer =
    !upper && ax < foyerHalf - r && z >= southEnd - r && z <= foyerEnd - r;
  if (!onCore && !inWing && !inFoyer) return false;
  if (upper && z > stairTop && z < stairFoot && ax < stairInner + r)
    return false;
  return Math.hypot(x, z) > (upper ? d.openingRadius : d.planterRadius) + r;
}
