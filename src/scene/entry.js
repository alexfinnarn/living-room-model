import * as T from "three/webgpu";
import { sx, sz } from "../dimensions.js";
import { postRadius, postTop, pegs, legs } from "../coatstand.js";
import { hangCoats } from "../coats.js";

// Window bench, cat pillow, coat stand with hats/hoodie, air purifier, and
// Fender CD-100CE acoustic guitar on its stand.
export function buildEntry(ctx, walls) {
  const {
    scene,
    palette,
    glow,
    texture,
    grain,
    addMesh,
    addGroup,
    addBox,
    addPlane,
    addCylinder,
    addEllipsoid,
    addSegment,
    addObstacle,
  } = ctx;
  const { wood, dark, black, white, wall, gold, mahogany } = palette;
  const { left } = walls;

  // Window bench and cat pillow.
  addBox(left, 0.53, 0.366, 0.305, 1.45, 0.091, 0.477, white, 0.018);
  for (const x of [-0.14, 1.2])
    for (const z of [0.132, 0.491])
      addBox(left, x, 0.18, z, 0.052, 0.36, 0.052, white);
  addBox(
    left,
    0.53,
    0.47,
    0.304,
    1.46,
    0.13,
    0.49,
    grain("#b2bdc0", 2, 401),
    0.059,
  );
  const pillow = addGroup(left, 1.042, 0.731, 0.278, -0.27);
  pillow.rotation.x = -0.19;
  addBox(pillow, 0, 0, 0, 0.37, 0.406, 0.161, "#c98042", 0.073);
  addPlane(pillow, 0, 0, 0.082, 0.333, 0.369, "cat");
  addObstacle(-2.27, -0.53, 0.56, 1.47);

  // Coat stand. Its parts are in metres (see coatstand.js).
  const rack = addGroup(left, -0.38, 0, 0.451);
  rack.name = "coat stand";
  rack.scale.set(1 / sz, 1, 1 / sx);
  addSegment(rack, [0, 0.4, 0], [0, postTop, 0], postRadius, mahogany);
  addCylinder(rack, 0, 1.377, 0, postRadius + 0.0004, 0.003, black);
  for (const { base, tip } of Object.values(pegs))
    addSegment(rack, base, tip, 0.011, mahogany);
  for (const [from, to] of Object.values(legs))
    addSegment(rack, from, to, 0.016, mahogany);
  hangCoats(rack, { obj: addMesh, oval: addEllipsoid, texture });
  addObstacle(-2.106, 0.372, 0.618, 0.55);

  // Air purifier.
  addBox(left, 0.29, 0.257, 0.902, 0.46, 0.514, 0.21, black, 0.044);
  addBox(left, 0.29, 0.424, 1.01, 0.24, 0.01, 0.008, glow("#395cff"));
  addObstacle(-1.65, -0.29, 0.22, 0.46);

  // Fender CD-100CE. Nut to saddle is 643 mm. Body outline estimated from the clip.
  const stand = addGroup(scene, -2.047, 0.098, -1.416);
  stand.scale.set(1 / sx, 1, 1 / sz);
  const guitar = addGroup(stand, 0, 0, 0, 0.652);
  guitar.rotation.x = -0.12;
  const outline = new T.Shape();
  outline.moveTo(0, 0);
  outline.bezierCurveTo(-0.18, -0.01, -0.232, 0.109, -0.16, 0.253);
  outline.bezierCurveTo(-0.107, 0.372, -0.226, 0.448, -0.087, 0.49);
  outline.lineTo(0.03, 0.503);
  outline.bezierCurveTo(0.058, 0.424, 0.155, 0.559, 0.157, 0.415);
  outline.bezierCurveTo(0.155, 0.35, 0.102, 0.342, 0.165, 0.233);
  outline.bezierCurveTo(0.249, 0.055, 0.12, 0, 0, 0);
  addMesh(
    guitar,
    new T.ExtrudeGeometry(outline, {
      depth: 0.109,
      bevelSize: 0.005,
      bevelThickness: 0.004,
      bevelSegments: 3,
    }),
    "#643d27",
    0,
    0,
    -0.11,
  );
  addMesh(guitar, new T.ShapeGeometry(outline), "#ebaf67", 0, 0, 0.006);
  for (const [r, z, c] of [
    [0.061, 0.0065, gold],
    [0.055, 0.0075, wall],
    [0.051, 0.0085, black],
  ])
    addMesh(guitar, new T.CircleGeometry(r, 48), c, 0, 0.338, z);
  addEllipsoid(guitar, -0.079, 0.262, 0.008, 0.043, 0.085, 0.003, black);
  addBox(guitar, 0, 0.625, 0, 0.052, 0.452, 0.03, "#372422", 0.005);
  addBox(guitar, 0, 0.208, 0.014, 0.148, 0.031, 0.017, dark, 0.005);
  addBox(guitar, 0, 0.208, 0.024, 0.075, 0.005, 0.004, white);
  addBox(guitar, 0, 0.851, 0.017, 0.045, 0.006, 0.008, white);
  for (let i = 1; i <= 20; i++)
    addBox(
      guitar,
      0,
      0.851 - 0.643 * (1 - 2 ** (-i / 12)),
      0.016,
      0.052,
      0.0016,
      0.002,
      "#c9bdb1",
    );
  addBox(guitar, 0, 0.926, 0, 0.08, 0.148, 0.03, wood, 0.011);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.007;
    addSegment(
      guitar,
      [x, 0.851, 0.022],
      [x * 1.55, 0.208, 0.025],
      0.00048,
      "#d5c8be",
    );
    addEllipsoid(
      guitar,
      i % 2 ? 0.048 : -0.048,
      0.883 + 0.041 * Math.floor(i / 2),
      0,
      0.011,
      0.008,
      0.007,
      white,
    );
  }
  for (const s of [-1, 1])
    addSegment(guitar, [s * 0.18, -0.09, 0.12], [0, 0.25, -0.14], 0.012, dark);
  addObstacle(-2.047, -1.416, 0.43, 0.48);
}
