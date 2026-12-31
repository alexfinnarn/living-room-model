// Approximate interior dimensions supplied by the occupant.
export const inch = 0.0254;
export const width = 164 * inch;
export const length = 13 * 12 * inch;
export const height = 87 * inch;
// Original plan coordinates to metres. Vertical positions already use metres.
export const sx = width / 5.1,
  sz = length / 4.4;
const diagonal = 55 * inch;
export const tvWidth = (diagonal * 16) / Math.hypot(16, 9);
export const tvHeight = (tvWidth * 9) / 16;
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
