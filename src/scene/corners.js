import * as T from "three/webgpu";
import {
  couch,
  endTable,
  height as ceilingY,
  sx,
  sz,
  width,
} from "../dimensions.js";

// Back and right nightstands, ceiling bake-only fill light, five-arm floor
// lamp, stereo stack, and stacked cartons.
export function buildCorners(ctx, walls) {
  const {
    scene,
    bakeOnly,
    palette,
    material,
    glow,
    addMesh,
    addGroup,
    addBox,
    addPlane,
    addCylinder,
    addEllipsoid,
    addObstacle,
    PI,
    HALF_PI,
  } = ctx;
  const { teal, red, wood, dark, black, white, wall, gold } = palette;
  const { back, right } = walls;

  function nightstand(parent, x, z = 0.433) {
    const grp = addGroup(parent, x, 0, z);
    addBox(grp, 0, 0.1955, 0, 0.55, 0.391, 0.52, wood, 0.014);
    addBox(grp, 0, 0.733, 0, 0.617, 0.056, 0.592, wood, 0.012);
    for (const s of [-1, 1])
      addBox(grp, 0.26 * s, 0.536, 0, 0.027, 0.35, 0.53, wood);
    addBox(grp, 0, 0.198, 0.269, 0.487, 0.289, 0.029, wood, 0.009);
    addBox(grp, 0, 0.23, 0.303, 0.146, 0.02, 0.029, dark);
    for (let i = 0; i < 5; i++)
      addBox(
        grp,
        0.11 - i * 0.055,
        0.494,
        0,
        0.049,
        0.206,
        0.353,
        [dark, wall, red, black, teal][i],
      );
    return grp;
  }

  const deskX = (width / 2 - endTable.end + endTable.width / 2) / sx,
    // Level with the back of the couch, so that the gap behind them is one.
    desk = nightstand(back, deskX, couch.gap / sz + 0.3);
  addObstacle(deskX, -1.77, 0.61, 0.6);
  addBox(desk, 0, 0.7655, -0.08, 0.37, 0.009, 0.229, white).rotation.y = -0.3;
  for (let i = 0; i < 2; i++) {
    const remote = addGroup(
      desk,
      0.135,
      0.7825,
      0.15 - i * 0.231,
      0.35 - i * 0.8,
    );
    addBox(remote, 0, 0, 0, 0.073, 0.025, 0.169, dark, 0.01);
    for (let k = 0; k < 5; k++)
      addBox(
        remote,
        0,
        0.014,
        -0.063 + 0.029 * k,
        0.052,
        0.004,
        0.009,
        "#928e8c",
      );
  }

  const table = nightstand(right, 0.76);
  table.children.forEach((o) => {
    if (o.material === wood) o.material = material(dark);
  });
  addBox(table, 0, 0.959, -0.239, 0.449, 0.4, 0.036, wood, 0.02);
  addBox(table, -0.111, 0.88, 0, 0.16, 0.233, 0.02, gold).rotation.x = -0.15;
  addObstacle(2.117, 0.76, 0.61, 0.62);
  addBox(table, 0, 0.871, -0.109, 0.47, 0.22, 0.16, black, 0.024);
  addPlane(table, -0.111, 0.88, 0.013, 0.141, 0.22, "book", -0.15);
  for (let j = 0; j < 2; j++) {
    addCylinder(
      table,
      0.122 - j * 0.113,
      0.838,
      0.153,
      0.051,
      0.146,
      j ? red : dark,
    );
    addCylinder(table, 0.122 - j * 0.113, 0.916, 0.153, 0.055, 0.01, white);
  }
  addCylinder(
    table,
    -0.179,
    0.8355,
    0.194,
    0.069,
    0.149,
    glow("#fff1c3", 3, 2),
  );

  // Floor lamp, ceiling fill (bake only), stereo, and stacked cartons.
  const LAMP = 17;
  // A weak ceiling light keeps the far side readable. Its position is a guess.
  const fill = addMesh(
    scene,
    new T.CircleGeometry(0.3, 32),
    glow("#fff1de", 11),
    0.22,
    ceilingY - 0.02,
    0.222,
  );
  fill.rotation.x = HALF_PI;
  fill.visible = false;
  bakeOnly.push(fill);

  const lamp = addGroup(scene, -2.204, 0, -1.96);
  addCylinder(lamp, 0, 0.88, 0, 0.012, 1.76, black);
  for (let i = 0; i < 5; i++) {
    const armGroup = addGroup(lamp, 0, 0, 0, (i * 2 * PI) / 5);
    const arm = new T.QuadraticBezierCurve3(
      new T.Vector3(0, 1.52, 0),
      new T.Vector3(0.025, 1.75, 0),
      new T.Vector3(0.202, 1.91, 0),
    );
    addMesh(
      armGroup,
      new T.TubeGeometry(arm, 16, 0.008, 8, false),
      dark,
      0,
      0,
      0,
    );
    addMesh(
      armGroup,
      new T.CylinderGeometry(0.083, 0.033, 0.139, 24),
      glow("#fff1de", LAMP, 6),
      0.209,
      1.947,
      0,
    ).rotation.z = -0.42;
    addEllipsoid(
      armGroup,
      0.236,
      2.01,
      0,
      0.051,
      0.059,
      0.05,
      glow("#fff1de", LAMP, 6),
    );
  }

  addBox(back, -1.926, 0.598, 0.232, 0.54, 1.195, 0.405, black, 0.023);
  addBox(back, -1.926, 1.19, 0.232, 0.613, 0.127, 0.455, dark, 0.016);
  for (let i = 0; i < 3; i++)
    addBox(
      back,
      -1.926 + i * 0.043,
      1.287 + i * 0.057,
      0.242,
      0.45 - i * 0.083,
      0.057,
      0.299,
      [wood, red, dark][i],
      0.009,
    );
  addObstacle(-1.925, -1.97, 0.58, 0.435);

  const carton = addGroup(scene, -1.189, 0, -0.796, -0.43);
  for (let i = 0; i < 2; i++) {
    const grp = addGroup(carton, 0, 0.208 + i * 0.415, 0, i * 0.21);
    addBox(grp, 0, 0, 0, 0.422, 0.414, 0.346, i ? "#ddd8cb" : "#99764e", 0.005);
    addBox(grp, 0, 0.209, 0, 0.422, 0.002, 0.061, "#b9aa90");
    addBox(grp, 0, 0.166, 0.174, 0.409, 0.046, 0.002, dark);
    addBox(grp, 0.096, -0.036, 0.175, 0.139, 0.158, 0.002, "#75848c");
    for (let k = 0; k < 6; k++)
      addBox(
        grp,
        -0.089,
        0.069 - 0.017 * k,
        0.175,
        0.155 - k * 0.012,
        0.007,
        0.003,
        dark,
      );
  }
  addObstacle(-1.189, -0.796, 0.54, 0.52);
}
