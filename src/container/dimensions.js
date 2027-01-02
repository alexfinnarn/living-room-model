// Sizes of the container in metres. The origin is the centre of its footprint,
// level with the bottom of the corner fittings. X runs along it toward the cargo
// doors, Y is up, and Z points out of the side with the glass door.
//
// Each group says where its numbers come from:
//   standard   the published size for this type, not yet checked with a tape
//   told       given by Alex
//   photo      worked out from the photos, usually good to about 5 cm
//   guess      plausible, with nothing to check it against
const inch = 0.0254,
  foot = 0.3048;

// standard: code 45G1 and the "9'6" HIGH" labels mean a 40 ft high cube.
export const length = 12.192,
  width = 2.438,
  height = 2.896,
  floor = 0.17,
  ceiling = 2.87;

// photo for the spacing and position of ridges, standard for their depth.
export const sideRibs = { pitch: 0.278, depth: 0.036, flat: 0.072, count: 42 },
  endRibs = { pitch: 0.25, depth: 0.045, flat: 0.11, count: 8 },
  post = 0.16,
  rail = { top: 0.1, bottom: 0.14 };

// photo: read from two sides each, because they stand out from the wall.
// The boxes stand about 0.1 m proud of the ridges.
export const proud = 0.103,
  door = { x: -0.03, bottom: 0.31, width: 0.965, height: 2.09, leaf: 0.813 },
  windows = [
    { x: 3.96, bottom: 1.53, width: 0.96, height: 0.645 },
    { x: -3.98, bottom: 1.53, width: 0.96, height: 0.645 },
  ];

// told: 2 ft high at the centre, 2x4 rafters, 1x4 purlins, metal panels 3 x 5 ft
// and a metal ridge cap over the gap. A 2x4 is really 1.5 x 3.5 in, a 1x4 is
// 0.75 x 3.5 in.
export const roof = {
  rise: 2 * foot,
  rafter: [1.5 * inch, 3.5 * inch],
  purlin: [0.75 * inch, 3.5 * inch],
  panel: [3 * foot, 5 * foot],
  // photo: slope, and how far the metal reaches past each end.
  slope: (22.2 * Math.PI) / 180,
  overhang: 0.305,
  spacing: 2 * foot,
  // guess
  purlins: 4,
  rib: 0.019,
  gap: 0.05,
  cap: 0.15,
};
export const panelsPerSide = Math.round(
  (length + 2 * roof.overhang) / roof.panel[0],
);

// photo: height of the ground below each corner, as [x, z, y].
export const ground = [
  [1, 1, 0.01],
  [1, -1, -0.07],
  [-1, 1, -0.06],
  [-1, -1, -0.17],
];

// guess: the door and windows stand out as far as a 2x4 on edge with vinyl over
// it, so siding is assumed to sit on that.
export const framing = 3.5 * inch,
  // A common vinyl panel has two 4 in courses.
  course = 4 * inch,
  sidingDepth = 0.5 * inch;

// Everything for the coop is a proposal, not something that exists.
export const coop = {
  hatch: { x: 1.1, bottom: 0.45, width: 0.36, height: 0.42 },
  run: { x: [-1.6, 2.6], depth: 3, height: 1.85 },
  nests: { x: -2.6, bottom: 0.75, width: 1.25, height: 0.42, depth: 0.4 },
  partition: 2.2,
};
