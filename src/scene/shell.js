import * as T from "three/webgpu";
import { height as ceilingY } from "../dimensions.js";

// Room shell: walls, baseboards, ceiling tiles, plank floor, artwork, window
// blinds, entry door + fanlight, right hallway, and front closet doorway.
// Local positive Z points out from each wall into the room.
export function buildShell(ctx) {
  const {
    scene,
    bakeOnly,
    palette,
    glow,
    texture,
    addMesh,
    addGroup,
    addBox,
    addPlane,
    addCylinder,
    addEllipsoid,
    addSegment,
    PI,
    HALF_PI,
  } = ctx;
  const { charcoal, dark, black, white, wall, gold } = palette;

  const left = addGroup(scene, -2.55, 0, 0, HALF_PI);
  const right = addGroup(scene, 2.55, 0, 0, -HALF_PI);
  const back = addGroup(scene, 0, 0, -2.2);
  const front = addGroup(scene, 0, 0, 2.2, PI);

  function panel(parent, x, w, h = ceilingY, y = h / 2) {
    addBox(parent, x, y, -0.05, w, h, 0.1, wall);
    if (h > 2) addBox(parent, x, 0.054, 0.014, w, 0.108, 0.028, white);
  }

  panel(back, 0, 5.1);
  panel(left, 0, 4.4);
  panel(front, 0.51, 4.08);
  panel(front, -2.49, 0.12);
  panel(front, -1.98, 0.9, ceilingY - 2.1, (ceilingY + 2.1) / 2);
  panel(right, -0.76, 2.88);
  panel(right, 1.97, 0.46);
  panel(right, 1.21, 1.06, ceilingY - 2.1, (ceilingY + 2.1) / 2);
  addBox(scene, 0, ceilingY + 0.05, 0, 5.12, 0.1, 4.4, white);

  // Staggered acoustic tiles, with a faint stipple on the face.
  const ceiling = texture(
    (g, w, h, rand) => {
      g.fillStyle = "#e7dfd0";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 80000; i++) {
        g.fillStyle = i % 2 ? "#67564726" : "#ffffff44";
        g.fillRect(rand() * w, rand() * h, 2, 2);
      }
      for (let row = 0; row < 14; row++) {
        for (let col = -1; col < 17; col++) {
          const u = (col + (row % 2) * 0.5) * 100,
            v = row * 100;
          g.strokeStyle = "#998f80";
          g.strokeRect(u, v, 100, 100);
          g.strokeStyle = "#fff7e9";
          g.strokeRect(u + 1, v + 1, 98, 98);
        }
      }
    },
    1700,
    1400,
    201,
  );
  addPlane(
    scene,
    0,
    ceilingY - 0.003,
    0,
    5.1,
    4.4,
    new T.MeshStandardMaterial({ map: ceiling }),
    HALF_PI,
  );

  const floorMap = texture(
    (g, w, h, rand) => {
      for (let i = 0; i < 28; i++)
        for (let j = -1; j < 4; j++) {
          const x = j * 560 + (i % 3) * 176,
            y = i * 64;
          g.fillStyle = "hsl(29 36% " + (44 + rand() * 11) + "%)";
          g.fillRect(x, y, 560, 64);
          g.strokeStyle = "#45250d88";
          g.strokeRect(x, y, 560, 64);
          for (let k = 0; k < 210; k++) {
            g.fillStyle = k % 2 ? "#fff4ca15" : "#331a101e";
            g.fillRect(x + rand() * 440, y + rand() * 63, rand() * 120, 1);
          }
        }
    },
    2048,
    1792,
    202,
  );
  addPlane(
    scene,
    0,
    0,
    0,
    5.1,
    4.4,
    new T.MeshStandardMaterial({ map: floorMap }),
    -HALF_PI,
  );

  function picture(parent, x, y, w, h, name) {
    addBox(parent, x, y, 0.026, w + 0.014, h + 0.014, 0.047, dark);
    addPlane(parent, x, y, 0.051, w, h, name);
  }
  picture(left, 1.58, 1.48, 0.65, 1.25, "tall");
  picture(back, -1.17, 1.62, 0.73, 0.94, "skull");
  picture(right, -1.44, 1.61, 1.22, 0.99, "almond");
  picture(right, -0.21, 1.61, 1, 0.51, "woods");
  picture(front, -0.95, 1.82, 0.76, 0.53, "dogs");

  // Thermostat and smoke alarm on the right wall.
  addBox(right, 0.46, 1.42, 0.039, 0.166, 0.11, 0.07, white, 0.013);
  addBox(right, 0.44, 1.43, 0.078, 0.067, 0.05, 0.01, dark);
  addCylinder(right, 0.56, 2.083, 0.039, 0.077, 0.06, white).rotation.x =
    HALF_PI;

  function windowBlind(parent, x, w, bottom, sill = 0.19) {
    const grp = addGroup(parent, 0, 0, 0);
    grp.scale.y = Math.min(1, (ceilingY - 0.115) / 2.24);
    addBox(grp, x, 1.33, 0.034, w, 1.69, 0.055, "#131b24");
    for (const s of [-1, 1])
      addBox(grp, x + (s * w) / 2, 1.33, 0.08, 0.068, 1.77, 0.098, white);
    addBox(grp, x, 2.2, 0.088, w + 0.14, 0.077, 0.14, white);
    addBox(grp, x, 0.485, sill / 2 + 0.001, w + 0.18, 0.069, sill, white);
    for (let y = 2.15; y > bottom; y -= 0.032)
      addBox(grp, x, y, 0.09, w - 0.062, 0.031, 0.025, "#b2aca7").rotation.x =
        -0.52;
    for (const s of [-1, 1])
      addCylinder(
        grp,
        x + s * (w * 0.5 - 0.122),
        (bottom + 2.15) / 2,
        0.114,
        0.003,
        2.15 - bottom,
        white,
      );
  }
  // Hidden behind the couch, so how far this sill comes out is a guess.
  windowBlind(back, 0.81, 1.74, 0.61, 0.11);
  windowBlind(left, 0.53, 1.085, 0.925);

  // Entry door, fanlight, light switch, and doormat.
  const door = addGroup(left, -1.18, 0, 0.032);
  addBox(door, 0, 1.04, 0, 0.91, 2.08, 0.056, "#ddd5c7");
  for (const s of [-1, 1]) {
    addBox(door, s * 0.487, 1.056, 0.04, 0.074, 2.13, 0.067, white);
    for (const y of [0.39, 1.08]) {
      addBox(door, s * 0.205, y, 0.03, 0.34, 0.59, 0.035, "#c5bcad", 0.015);
      addBox(door, s * 0.205, y, 0.047, 0.308, 0.553, 0.025, wall, 0.012);
    }
  }
  addBox(door, 0, 2.104, 0.04, 1.05, 0.074, 0.067, white);
  addMesh(
    door,
    new T.CircleGeometry(0.343, 40, 0, PI),
    "#444148",
    0,
    1.52,
    0.031,
  );
  for (let a = 0; a < 3.15; a += PI / 4)
    addSegment(
      door,
      [0, 1.52, 0.034],
      [0.35 * Math.cos(a), 1.52 + 0.35 * Math.sin(a), 0.034],
      0.012,
      white,
    );
  addBox(door, 0.36, 0.913, 0.077, 0.076, 0.2, 0.064, dark, 0.021);
  addBox(door, 0.29, 0.92, 0.124, 0.17, 0.028, 0.034, black);
  addEllipsoid(door, 0, 1.45, 0.04, 0.024, 0.024, 0.015, gold);
  addBox(left, -0.26, 1.13, 0.019, 0.13, 0.12, 0.038, white);
  addBox(left, -1.15, 0.013, 0.46, 1.03, 0.022, 0.74, charcoal);

  // Right-wall open hallway and front-wall closet doorway.
  for (const [parent, x, w] of [
    [right, 1.21, 1.06],
    [front, -1.98, 0.9],
  ]) {
    const grp = addGroup(parent, x, 0, 0);
    addBox(grp, 0, 1.1, -1.41, w, 2.2, 0.04, "#292426");
    addBox(grp, 0, 0.0, -0.7, w, 0.02, 1.4, "#664734");
    for (const s of [-1, 1]) {
      addBox(grp, (w * s) / 2, 1.05, -0.7, 0.05, 2.1, 1.4, "#766858");
      addBox(grp, (w * s) / 2, 1.05, 0.02, 0.075, 2.13, 0.062, white);
    }
    addBox(grp, 0, 2.11, 0.026, w + 0.08, 0.07, 0.057, white);
    if (parent === right) {
      // Open passage, with a door at the far end and a gold framed mirror.
      addBox(grp, 0, 1.035, -1.37, 0.85, 2.07, 0.035, wall);
      for (const u of [-0.18, 0.18])
        for (const y of [0.43, 1.16, 1.81])
          addBox(grp, u, y, -1.34, 0.302, 0.428, 0.035, white, 0.012);
      addBox(grp, 0.49, 1.19, -0.46, 0.045, 1.41, 0.57, gold);
      addBox(grp, 0.462, 1.19, -0.46, 0.012, 1.35, 0.51, "#83837c");
      // Spill from the rooms beyond the hall.
      const spill = addEllipsoid(
        grp,
        0,
        1.95,
        -0.6,
        0.12,
        0.05,
        0.12,
        glow("#ffdfba", 9),
      );
      spill.visible = false;
      bakeOnly.push(spill);
      continue;
    }
    const leaf = addGroup(grp, -w / 2 + 0.04, 0, 0, 0.61);
    for (const x of [0.325, 0.465])
      addSegment(leaf, [x, 2.04, 0.066], [x, 1.48, 0.069], 0.003, wall);
    addSegment(leaf, [0.24, 1.48, 0.08], [0.55, 1.48, 0.08], 0.018, black);
    for (const x of [0.29, 0.5])
      addSegment(leaf, [x, 1.37, 0.1], [0.397, 1.334, 0.1], 0.024, black);

    addBox(leaf, 0.39, 1.025, 0, 0.78, 2.05, 0.045, "#cec4b6");
    for (const a of [0.21, 0.57])
      for (const y of [0.45, 1.14, 1.76])
        addBox(leaf, a, y, 0.029, 0.298, 0.493, 0.032, wall, 0.012);
    addEllipsoid(leaf, 0.7, 0.97, 0.07, 0.04, 0.04, 0.045, dark);
  }

  return { left, right, back, front };
}
