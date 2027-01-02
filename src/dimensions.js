// Room measurements and furniture estimates.
// Units are metres. Y points up, the sectional is toward negative Z, and the
// entry door is on the negative X wall.

export const inch = 0.0254;

// --- Measured / supplied interior dimensions (approximate) ---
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

// Reported along the window wall, from the corner with the right wall. The gap
// is at least this much. What is left between the couch and the end table is 2 in.
export const couch = { end: 107 * inch, gap: 5 * inch };
export const endTable = { end: 129 * inch, width: 20 * inch };

// Legacy 5.10 x 4.40 plan-grid to metres scale factors. Vertical coordinates
// already use metres. Objects that must keep true proportions divide by sx/sz.
export const sx = width / 5.1,
  sz = length / 4.4;

// The diagonal was reported and the panel is taken to be 16:9. Everything else
// is an estimate. x, z and depth are in plan units, and the rest is in metres.
// x, y and z are the centre of the bezel, which adds `frame` to the panel's width
// and height. The panel sits `raise` above that centre.
const diagonal = 55 * inch,
  panel = (diagonal * 16) / Math.hypot(16, 9);
export const tv = {
  x: -0.114,
  y: 1.012,
  z: 1.974,
  width: panel,
  height: (panel * 9) / 16,
  frame: 0.024,
  depth: 0.056,
  raise: 0.002,
};

// --- Shared wall hardware ---
// Coat hook rail on the front (TV) wall in local coordinates. X is in plan
// units along the front wall toward the entry door; heights are in metres.
export const entryHooks = {
  firstX: 1.15,
  spacing: 0.243,
  railY: 1.435,
  hookY: 1.418,
};

// --- Estimated furniture dimensions (scaled from references) ---
// The coat stand's estimates live in coatstand.js.

// Scaled against the sectional in references 2329 and 2330. Centres are in plan
// coordinates. Width runs along X, depth along Z, all sizes in metres.
export const ottoman = {
  x: -0.06,
  z: -0.62,
  width: 1,
  depth: 0.8,
  height: 0.5,
};

export const coffeeTable = {
  x: 1.153,
  // 6 cm nearer the TV than the photos suggest, to clear the couch.
  z: -0.575,
  width: 0.55,
  depth: 0.9,
  height: 0.45,
};

// Scaled against the TV and the wall in references 2348 and 2349. The top
// overhangs the legs, so this is the size of the top.
export const mediaStand = {
  x: -0.114,
  z: 1.943,
  width: 1.47,
  depth: 0.4,
  height: 0.59,
};

// Fitted to reference 2332 against the ceiling height, good to about 2 cm.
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
