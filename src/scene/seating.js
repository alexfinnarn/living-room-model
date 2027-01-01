import * as T from "three/webgpu";
import { sx, sz, ottoman, coffeeTable } from "../dimensions.js";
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

  function sofa(parent, seats) {
    const w = seats * 0.78;
    addBox(parent, 0, 0.218, 0.49, w, 0.36, 0.94, charcoal, 0.067);
    addBox(parent, 0, 0.55, 0.119, w, 0.79, 0.216, charcoal, 0.085);
    for (let i = 0; i < seats; i++) {
      const x = (i - (seats - 1) / 2) * 0.78;
      addBox(parent, x, 0.454, 0.581, 0.777, 0.19, 0.796, charcoal, 0.073);
      addBox(
        parent,
        x,
        0.757,
        0.195,
        0.788,
        0.554,
        0.266,
        charcoal,
        0.09,
      ).rotation.x = -0.157;
    }
  }

  sofa(addGroup(back, 0.72, 0, 0), 4);
  sofa(addGroup(right, -0.45, 0, 0), 2);
  addBox(back, -0.876, 0.455, 0.5, 0.205, 0.71, 0.98, charcoal, 0.084);
  addBox(right, 0.35, 0.46, 0.49, 0.198, 0.726, 0.95, charcoal, 0.077);
  addObstacle(0.68, -1.68, 3.35, 1.06);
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
    const grp = addGroup(back, 0.32, 0, 0.645, 0.035),
      ramp = T.MathUtils.smoothstep,
      // Top of the seat. It dips at the seams and rounds off at the front.
      seat = (x, z) => {
        const over = Math.max(0, z + 0.645 - 0.906),
          seam = (x + 0.38) / 0.78;
        return (
          0.475 +
          Math.sqrt(Math.max(0, 0.073 ** 2 - over ** 2)) -
          0.014 * Math.exp(-((16 * (seam - Math.round(seam))) ** 2))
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
      base: seat,
      bend: wavy,
    });
    drape(grp, -0.095, 0.115, 0.73, 0.25, 0.032, "quilt", {
      base: seat,
      bend: wavy,
    });
    // Turned end. The far corner leans up against the back cushion and a layer
    // below it fills the gap.
    drape(grp, 0.595, -0.09, 0.36, 0.36, 0.04, backing, {
      base: seat,
      bend: slant,
    });
    drape(grp, 0.565, -0.01, 0.4, 0.55, 0.042, backing, {
      base: (x, z) =>
        seat(x, z) +
        0.04 * ramp(x, 0.4, 0.5) * (1 - ramp(z, 0, 0.12)) +
        0.075 * ramp(x, 0.38, 0.72) * (1 - ramp(z, -0.3, 0.12)),
      bend: slant,
      puff: diamonds,
    });
    // Upper fold. The picture spans 2.56 by 1.86 blocks, stitched in thirds.
    drape(grp, 0, 0, 0.9, 0.58, 0.04, "quilt", {
      base: (x, z) =>
        seat(x, z) +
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
    const grp = addGroup(right, -0.945, 0, 0.6, 0.12),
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
    -0.23,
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
