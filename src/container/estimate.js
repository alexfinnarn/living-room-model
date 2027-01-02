// How much light each color reflects, and how much paint or vinyl a choice
// takes. Everything is worked out from dimensions.js, so it is only as good as
// the sizes there.
import {
  coop,
  door,
  endRibs,
  height,
  length,
  post,
  rail,
  sideRibs,
  width,
  windows,
} from "./dimensions.js";
import { choices, cutsFor, sidingAreas } from "./options.js";
import { corrugated } from "./sheet.js";
import { openings } from "./today.js";

const L = length / 2,
  W = width / 2,
  foot = 0.3048,
  sqft = foot * foot;

// From the worksheet of the Vinyl Siding Institute: add 10% to everything, and
// leave ordinary doors and windows in the area. Trim usually comes in 12 ft.
export const waste = 0.1,
  piece = 12,
  // Square feet per gallon and coat, from the data sheet of Sherwin-Williams
  // Metalastic DTM, which asks for two coats on steel outdoors. Their thicker
  // Sher-Cryl 1300 covers 80 to 140 but may need only one.
  coverage = [190, 315],
  coats = 2;

// Light reflectance value: the share of visible light a color sends back, from
// 0 for black to 100 for white. Paint makers measure it on a sample. This is
// the same quantity worked out from the screen color.
export function reflectance(color) {
  const [r, g, b] = [16, 8, 0].map((shift) => {
    const v = ((color >> shift) & 255) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 100 * (0.2126 * r + 0.7152 * g + 0.0722 * b);
}

// How much longer ridged steel is than the wall it covers.
export function folded(ribs, half) {
  const points = corrugated(ribs, half);
  let along = 0;
  for (let i = 1; i < points.length; i++)
    along += Math.hypot(
      points[i][0] - points[i - 1][0],
      points[i][1] - points[i - 1][1],
    );
  return along / (2 * half);
}

// Outside steel in square metres: three ridged walls with their frames, and the
// cargo doors as if they were flat.
export function steelArea(state) {
  const cuts = cutsFor(state),
    size = ({ a, b }) => (a[1] - a[0]) * (b[1] - b[0]);
  const wall = (face, half, ribs) => {
    const panel = 2 * (half - post) * (height - rail.top - rail.bottom),
      holes = [...openings[face], ...(cuts[face] ?? [])],
      open = holes.reduce((sum, hole) => sum + size(hole), 0);
    return {
      ridged: (panel - open) * folded(ribs, half - post),
      frame: 2 * half * height - panel,
    };
  };
  const walls = {
    door: wall("door", L, sideRibs),
    window: wall("window", L, sideRibs),
    blank: wall("blank", W, endRibs),
  };
  const total = Object.values(walls).reduce(
    (sum, { ridged, frame }) => sum + ridged + frame,
    width * height,
  );
  return { walls, total };
}
export function paintFor(state) {
  const area = steelArea(state).total / sqft,
    gallons = coverage.map((each) =>
      Math.ceil((area * coats * (1 + waste)) / each),
    );
  return { area, gallons: [Math.min(...gallons), Math.max(...gallons)] };
}

export function vinylFor(state) {
  const areas = sidingAreas(),
    area = areas.reduce((sum, { area }) => sum + area, 0) / sqft,
    around = ({ width, height }) => 2 * (width + height);
  let starter = 0,
    // The door has no channel along its sill.
    channel = door.width + 2 * door.height;
  for (const { edge, base, face } of areas) {
    channel += edge;
    // Vertical boards, and the gable over the cargo doors, stand in a channel.
    if (state.boards === "vertical" || face === "cargo") channel += base;
    else starter += base;
  }
  for (const window of windows) channel += around(window);
  if (state.coop === "on") channel += around(coop.hatch) + around(coop.nests);
  const pieces = (run) => Math.ceil(((run / foot) * (1 + waste)) / piece);
  return {
    area,
    // A square is 100 square feet.
    squares: Math.ceil((area * (1 + waste)) / 100),
    starter: pieces(starter),
    channel: pieces(channel),
    // Each is shorter than one piece.
    corners: 4,
  };
}

const round = (v) => (Math.round(v / 10) * 10).toLocaleString("en-US");
// Lines to show beside the choices.
export function summary(state) {
  if (state.finish === "none") return [];
  const { name, color } = choices.color.values[state.color],
    light = `${name} reflects about ${Math.round(reflectance(color))}% of light (LRV).`;
  if (state.finish === "paint") {
    const { area, gallons } = paintFor(state);
    return [
      light,
      `Paint: ${gallons.join(" to ")} gallons for ${coats} coats on ${round(area)} sq ft of steel, with 10% spare.`,
    ];
  }
  const { area, squares, starter, channel, corners } = vinylFor(state);
  return [
    light,
    `Vinyl: ${squares} squares for ${round(area)} sq ft of wall, with 10% spare.`,
    `Trim in ${piece} ft pieces: ${starter ? `${starter} starter strip, ` : ""}${channel} J-channel, ${corners} corner posts.`,
  ];
}
