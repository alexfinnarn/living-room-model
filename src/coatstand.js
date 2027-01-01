// Shared by the scene and the hoodie, which is hung on the same peg. Metres from
// the foot of the post. X points to the window, Y up and Z into the room. Heights
// come from reference 2351, scaled by the measured ceiling. Depths are estimates.
export const postRadius = 0.021,
  postTop = 1.678;
export const pegs = {
  alpine: { base: [0, 1.49, 0], tip: [0.066, 1.576, 0.05] },
  green: { base: [0, 1.4, 0], tip: [0.066, 1.485, -0.04] },
  grey: { base: [0, 1.265, 0], tip: [-0.05, 1.345, -0.062] },
  hoodie: { base: [0, 1.135, 0], tip: [-0.062, 1.215, 0.066] },
  helmet: { base: [0, 0.865, 0], tip: [0.07, 0.94, 0.03] },
  low: { base: [0, 0.79, 0], tip: [0.03, 0.86, -0.074] },
};
const foot = (angle) => [
  [0, 0.42, 0],
  [0.24 * Math.cos(angle), 0.012, 0.24 * Math.sin(angle)],
];
// Turned so that one leg passes behind the shoe rack instead of through it.
export const legs = {
  nearest: foot(1.92),
  wall: foot(4.01),
  window: foot(6.11),
};
