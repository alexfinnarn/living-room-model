// Approximate interior dimensions supplied by the occupant.
export const inch = 0.0254;
export const width = 164 * inch;
export const length = 13 * 12 * inch;
export const height = 87 * inch;
// Occupant measurements in local room axes, independent of the living room grid.
export const musicRoom = {
  width: 115 * inch,
  length: 151 * inch,
  height: 93 * inch,
};
// Approximate hallway length reported by the occupant for the planned extension.
export const hallwayLength = 77 * inch;
// Original plan coordinates to metres. Vertical positions already use metres.
export const sx = width / 5.1,
  sz = length / 4.4;
const diagonal = 55 * inch;
export const tvWidth = (diagonal * 16) / Math.hypot(16, 9);
export const tvHeight = (tvWidth * 9) / 16;
// The coat stand's estimates are in coatstand.js.

// Estimates scaled against the sectional in references 2329 and 2330. Centres are
// in plan coordinates. Width runs along X, depth along Z, all sizes in metres.
export const ottoman = {
  x: -0.06,
  z: -0.62,
  width: 1,
  depth: 0.8,
  height: 0.5,
};
export const coffeeTable = {
  x: 1.153,
  z: -0.64,
  width: 0.55,
  depth: 0.9,
  height: 0.45,
};
// Estimate from references 2348 and 2349, scaled against the TV and the wall.
// The top overhangs the legs, so this is the size of the top.
export const mediaStand = {
  x: -0.114,
  z: 1.943,
  width: 1.47,
  depth: 0.4,
  height: 0.59,
};
// Sizes fitted to reference 2332 against the ceiling height, good to about 2 cm.
// Every part is square. Depth in the room was the least certain.
export const scratchingPost = {
  x: 1.85,
  z: 1.6,
  height: 0.84,
  base: 0.41,
  collar: 0.178,
  column: 0.146,
  cap: 0.182,
};
