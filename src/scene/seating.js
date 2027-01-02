import * as T from "three/webgpu";
import { couch, sx, sz, ottoman, coffeeTable, width } from "../dimensions.js";
import { fold, padding } from "../quilt.js";

// Sectional sofa, folded quilt, argyle throw, teal cover & pillow, ottoman,
// and black coffee table.
export function buildSeating(ctx, walls) {
  const {
    scene,
    glossy,
    palette,
    texture,
    addMesh,
    addGroup,
    addBox,
    addObstacle,
    HALF_PI,
  } = ctx;
  const { charcoal, teal, wood } = palette;
  const { back, right } = walls;

  // The sectional, from references 2329 and 2330 and calibration photos 2347 and
  // 2350. Its back runs along both walls into the corner. The seams are estimates.
  // It stands off the window wall, and its arm ends where that was measured.
  const out = couch.gap / sz - 0.011,
    armEnd = (width / 2 - couch.end) / sx,
    // Ends of the seats: inside one arm, inside the other, and the inner corner.
    left = armEnd + 0.1385,
    near = 0.33,
    front = -2.2 + 0.979 + out,
    inner = 2.55 - 0.979,
    seams = [0.25, inner];
  // Parts along a wall, from a to b.
  const run = (parent, a, b, y, z, h, d, r, tilt = 0) => {
    const mesh = addBox(parent, (a + b) / 2, y, z, b - a, h, d, charcoal, r);
    mesh.rotation.x = tilt;
  };
  const windowSide = addGroup(back, 0, 0, out);
  run(windowSide, left, 2.53, 0.218, 0.49, 0.36, 0.94, 0.067);
  run(windowSide, left, 2.53, 0.55, 0.119, 0.79, 0.216, 0.085);
  run(right, front - 0.05, near, 0.218, 0.49, 0.36, 0.94, 0.067);
  run(right, -2.2 + out + 0.1, near, 0.55, 0.119, 0.79, 0.216, 0.085);
  for (const [a, b] of [
    [left, seams[0]],
    [seams[0], inner],
    [inner, 2.4],
  ])
    run(windowSide, a, b - 0.003, 0.454, 0.581, 0.19, 0.796, 0.073);
  run(right, front, near, 0.454, 0.581, 0.19, 0.796, 0.073);
  for (const [a, b] of [
    [left, 0.192],
    [0.192, 1.259],
    [1.259, 2.25],
  ])
    run(windowSide, a, b + 0.008, 0.757, 0.195, 0.554, 0.266, 0.09, -0.157);
  for (const [a, b] of [
    [-1.76, -0.745],
    [-0.745, near - 0.06],
  ])
    run(right, a, b + 0.008, 0.757, 0.195, 0.554, 0.266, 0.09, -0.157);
  addBox(
    back,
    armEnd + 0.1025,
    0.455,
    0.5 + out,
    0.205,
    0.71,
    0.98,
    charcoal,
    0.084,
  );
  addBox(right, 0.35, 0.46, 0.49, 0.198, 0.726, 0.95, charcoal, 0.077);
  // A loose cushion leans on each arm.
  addBox(
    back,
    armEnd + 0.31,
    0.72,
    0.62 + out,
    0.17,
    0.4,
    0.56,
    charcoal,
    0.08,
  ).rotation.z = 0.25;
  addBox(right, 0.145, 0.76, 0.64, 0.17, 0.4, 0.56, charcoal, 0.08).rotation.z =
    -0.25;
  addObstacle(
    (armEnd - 0.0165 + 2.355) / 2,
    (front + 0.071 - 2.21) / 2,
    2.3715 - armEnd,
    front + 0.071 + 2.21,
  );
  addObstacle(2.04, -0.4, 1.03, 1.7);

  // Add a fold of cloth centred on x, z. See quilt.js for the shape.
  function drape(
    parent,
    x,
    z,
    w,
    d,
    t,
    c,
    { base, bend, puff = () => 0, reach },
  ) {
    const rest = (a, e) => base(a + x, e + z);
    return addMesh(
      parent,
      fold(w, d, t, { base: rest, bend, puff, reach }),
      c,
      x,
      0,
      z,
    );
  }

  // Quilt from reference 2330, folded over so its red backing shows at one end.
  // Each layer rests on the seat and on the layers below it.
  {
    const quiltX = 0.72,
      grp = addGroup(back, quiltX, 0, 0.645 + out, 0.035),
      ramp = T.MathUtils.smoothstep,
      // Top of the seat. It dips at the seams and rounds off at the front.
      cushion = (x, z) => {
        const over = Math.max(0, z + 0.645 - 0.906);
        return (
          0.475 +
          Math.sqrt(Math.max(0, 0.073 ** 2 - over ** 2)) -
          0.014 *
            Math.max(
              ...seams.map((at) => Math.exp(-((20 * (x + quiltX - at)) ** 2))),
            )
        );
      },
      wavy = (x, z) => [
        x + 0.007 * Math.sin(11 * z + 1),
        z + 0.009 * Math.sin(8 * x + 0.6) + 0.004 * Math.sin(19 * x),
      ],
      slant = (x, z) => [
        x + 0.02 * Math.sin(7 * z),
        z - 0.3 * (x + 0.2) * ramp(z, -0.29, 0.29),
      ],
      diamonds = (u, v) => 0.013 * padding(3 * u, 5 * v);

    // Red cotton with pale stitches and the cream lining of the open edge.
    const backing = new T.MeshStandardMaterial({
      map: texture(
        (g, w, h, rand) => {
          g.fillStyle = "#8e2433";
          g.fillRect(0, 0, w, h);
          for (let i = 0; i < 12000; i++) {
            g.fillStyle = i % 2 ? "#d8808a38" : "#4a081438";
            g.fillRect(rand() * w, rand() * h, 2, 2);
          }
          for (const [width, color] of [
            [22, "#4a081420"],
            [8, "#4a081440"],
            [1.2, "#e9b9b090"],
          ]) {
            g.lineWidth = width;
            g.strokeStyle = color;
            g.beginPath();
            for (let i = -5; i < 3; i++)
              for (const y of [0, h]) {
                g.moveTo((i * w) / 3, y);
                g.lineTo(((i + 5) * w) / 3, h - y);
              }
            g.stroke();
          }
          g.fillStyle = "#d9cbb4";
          g.strokeStyle = "#3d0a14";
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(w * 0.9, h * 0.1);
          g.quadraticCurveTo(w * 0.93, h * 0.32, w * 0.9, h * 0.52);
          g.quadraticCurveTo(w * 0.885, h * 0.3, w * 0.9, h * 0.1);
          g.stroke();
          g.fill();
        },
        512,
        512,
        301,
      ),
    });

    // Lower fold. Its left end shows the backing behind and patchwork in front.
    drape(grp, -0.1, -0.13, 0.74, 0.3, 0.034, backing, {
      base: cushion,
      bend: wavy,
    });
    drape(grp, -0.095, 0.115, 0.73, 0.25, 0.032, "quilt", {
      base: cushion,
      bend: wavy,
    });
    // Turned end. The far corner leans up against the back cushion and a layer
    // below it fills the gap.
    drape(grp, 0.595, -0.09, 0.36, 0.36, 0.04, backing, {
      base: cushion,
      bend: slant,
    });
    drape(grp, 0.565, -0.01, 0.4, 0.55, 0.042, backing, {
      base: (x, z) =>
        cushion(x, z) +
        0.04 * ramp(x, 0.4, 0.5) * (1 - ramp(z, 0, 0.12)) +
        0.075 * ramp(x, 0.38, 0.72) * (1 - ramp(z, -0.3, 0.12)),
      bend: slant,
      puff: diamonds,
    });
    // Upper fold. The picture spans 2.56 by 1.86 blocks, stitched in thirds.
    drape(grp, 0, 0, 0.9, 0.58, 0.04, "quilt", {
      base: (x, z) =>
        cushion(x, z) +
        0.03 * (1 - ramp(z, 0.19, 0.27)) * (1 - ramp(x, 0.2, 0.36)) +
        0.052 * ramp(x, 0.26, 0.42),
      bend: wavy,
      puff: (u, v) =>
        0.011 * padding(3 * (2.56 * u - 0.5), 3 * (1.86 * v - 0.62)) +
        0.007 * Math.sin(9 * u + 4 * v + 1) +
        0.006 * Math.sin(8 * v - 7 * u) -
        0.016 * Math.exp(-((u - 0.4) ** 2 + (v - 0.62) ** 2) / 0.008),
      reach: [0.03, 0.07],
    }).name = "quilt";
  }

  // Argyle throw left crumpled in the corner beside the pillow.
  {
    const grp = addGroup(right, -1.37, 0, 0.6, 0.12),
      seat = () => 0.546,
      limp = (x, z) => [
        x + 0.022 * Math.sin(9 * z + 0.5) + 0.008 * Math.sin(23 * z),
        z + 0.02 * Math.sin(10 * x + 2) + 0.008 * Math.sin(27 * x + 1),
      ];
    const argyle = new T.MeshStandardMaterial({
      map: texture(
        (g, w, h, rand) => {
          const n = 5,
            s = w / n;
          g.fillStyle = "#cbab7c";
          g.fillRect(0, 0, w, h);
          for (let j = 0; j <= 2 * n; j++)
            for (let i = 0; i <= n; i++) {
              const x = (i + (j % 2) / 2) * s,
                y = (j * s) / 2;
              g.fillStyle =
                j % 2 ? "#27345a" : ["#d9cba9", "#85776b"][(i + j / 2) % 2];
              g.beginPath();
              g.moveTo(x, y - s / 2);
              g.lineTo(x + s / 2, y);
              g.lineTo(x, y + s / 2);
              g.lineTo(x - s / 2, y);
              if (j % 2 === 0 || (i + (j - 1) / 2) % 2) g.fill();
            }
          g.strokeStyle = "#efe6d0";
          g.lineWidth = 2;
          g.setLineDash([9, 7]);
          g.beginPath();
          for (let i = -n; i < n; i++)
            for (const y of [0, h]) {
              g.moveTo((i + 0.25) * s, y);
              g.lineTo((i + 0.25) * s + h, h - y);
            }
          g.stroke();
          // Whipped hem and fleece.
          g.strokeStyle = "#e6d6b4";
          g.lineWidth = 16;
          g.setLineDash([4, 3]);
          g.strokeRect(8, 8, w - 16, h - 16);
          for (let i = 0; i < 20000; i++) {
            g.fillStyle = i % 2 ? "#ffffff16" : "#00000020";
            g.fillRect(rand() * w, rand() * h, 3, 2);
          }
        },
        512,
        512,
        302,
      ),
    });
    const crease = (a) => (0.5 + 0.5 * Math.sin(a)) ** 3;
    drape(grp, -0.02, 0.035, 0.52, 0.48, 0.026, argyle, {
      base: seat,
      bend: limp,
    });
    drape(grp, 0.02, 0.02, 0.44, 0.44, 0.022, argyle, {
      base: () => seat() + 0.026,
      bend: limp,
      puff: (u, v) =>
        0.03 * crease(9 * u + 5 * v + 1.5 * Math.sin(5 * v)) +
        0.02 * crease(11 * v - 6 * u + 2 * Math.sin(4 * u) + 2),
    });
  }

  // Teal cover and pillow on the right-wall sofa.
  addBox(right, -0.231, 0.574, 0.659, 0.847, 0.064, 0.65, teal, 0.031);
  addBox(right, -0.23, 0.431, 0.966, 0.854, 0.327, 0.067, teal, 0.032);
  addBox(
    right,
    -0.6,
    0.901,
    0.426,
    0.498,
    0.52,
    0.186,
    teal,
    0.091,
  ).rotation.x = -0.393;

  // Ottoman in the sofa fabric on short wooden legs.
  {
    const { x, z, width, depth, height } = ottoman,
      w = width / sx,
      d = depth / sz,
      grp = addGroup(scene, x, 0, z);
    addBox(grp, 0, 0.195, 0, w - 0.02, 0.21, d - 0.02, charcoal, 0.03);
    addBox(grp, 0, height - 0.11, 0, w, 0.22, d, charcoal, 0.075);
    for (const u of [-1, 1])
      for (const v of [-1, 1])
        addBox(
          grp,
          u * (w / 2 - 0.09),
          0.048,
          v * (d / 2 - 0.09),
          0.055,
          0.096,
          0.05,
          wood,
        );
    addObstacle(x, z, w, d);
  }

  // Black coffee table. Turned so the wood grain follows its long side.
  {
    const { x, z, width, depth, height } = coffeeTable,
      w = width / sx,
      d = depth / sz,
      grp = addGroup(scene, x, 0, z, HALF_PI),
      ebony = new T.MeshStandardMaterial({
        roughness: 0.5,
        map: texture(
          (g, w, h, rand) => {
            g.fillStyle = "#1a1716";
            g.fillRect(0, 0, w, h);
            for (let i = 0; i < 900; i++) {
              g.fillStyle = i % 3 ? "#0a080866" : "#4a423e2e";
              g.fillRect(
                rand() * w * 1.4 - w * 0.4,
                rand() * h,
                60 + rand() * 260,
                1 + rand() * 2,
              );
            }
          },
          512,
          512,
          303,
        ),
      });
    glossy.push(ebony);
    addBox(grp, 0, height - 0.025, 0, d, 0.05, w, ebony, 0.004);
    for (const u of [-1, 1])
      for (const v of [-1, 1])
        addBox(
          grp,
          u * (d / 2 - 0.028),
          (height - 0.05) / 2,
          v * (w / 2 - 0.031),
          0.05 / sz,
          height - 0.05,
          0.05 / sx,
          ebony,
        );
    addObstacle(x, z, w, d);
  }
}
