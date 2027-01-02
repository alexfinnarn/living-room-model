// Hang the hoodie on its peg and save the settled shape to src/hoodie.json.
// Run with npm run hoodie after changing the pattern, the peg or the shoe rack.
//
// Two flat panels are sewn at the sides, shoulders and hood, then hung from the
// top of the hood. Two boards press the folds together while it falls and back
// off before it comes to rest. Pattern sizes are estimates in metres.
//
// The axes match the coat stand in src/scene/entry.js, with the post at zero. X points
// to the window, Y up and Z into the room.
import { writeFile } from "node:fs/promises";
import { postRadius, pegs, legs } from "../../src/coatstand.js";
const out = process.argv[2] ?? "src/hoodie.json",
  STEP = 0.0145, // Distance between cloth points.
  THICK = 0.0115, // Closest that two layers may come.
  SKIN = 0.004, // Gap kept from the stand.
  YAW = 0.35, // Turns the printed back from the door toward the room.
  SUBSTEPS = 40,
  FRAMES = 900,
  STILL = 0.0004; // Settled once the typical point moves less in 25 frames.
let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const dist = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
const tip = pegs.hoodie.tip,
  hook = [tip[0], tip[1] + 0.004, tip[2]];

// Right half of the outline, from the middle of the hem to the top of the hood.
const top = 1.1;
function curve(...points) {
  const p = [points[0], ...points, points.at(-1)],
    line = [];
  for (let i = 1; i < p.length - 2; i++)
    for (let k = 0; k < 8; k++) {
      const t = k / 8,
        [a, b, c, d] = p.slice(i - 1, i + 3);
      line.push(
        [0, 1].map(
          (n) =>
            0.5 *
            (2 * b[n] +
              (c[n] - a[n]) * t +
              (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
              (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3),
        ),
      );
    }
  return [...line, points.at(-1)];
}
const armpit = [0.272, 0.455],
  cuffIn = [0.376, 0.182],
  cuffOut = [0.46, 0.221],
  neck = [0.092, 0.738],
  runs = [
    // Each is a line and whether it is an open edge rather than a seam.
    [
      [
        [0, 0],
        [0.262, 0],
      ],
      true,
    ],
    [curve([0.262, 0], [0.287, 0.07], [0.284, 0.25], armpit), false],
    [curve(armpit, [0.327, 0.32], cuffIn), false],
    [[cuffIn, cuffOut], true],
    [
      curve(cuffOut, [0.385, 0.445], [0.295, 0.645], [0.225, 0.695], neck),
      false,
    ],
    [
      curve(
        neck,
        [0.142, 0.8],
        [0.168, 0.92],
        [0.14, 1.04],
        [0.07, 1.092],
        [0, top],
      ),
      false,
    ],
  ];
function spaced(line) {
  const parts = line.slice(1).map((p, i) => dist(p, line[i])),
    total = parts.reduce((a, b) => a + b),
    count = Math.max(1, Math.round(total / STEP));
  return Array.from({ length: count }, (_, k) => {
    let left = (total * k) / count,
      i = 0;
    while (left > parts[i]) left -= parts[i++];
    const t = left / parts[i];
    return [0, 1].map((n) => line[i][n] + (line[i + 1][n] - line[i][n]) * t);
  });
}
// The corner between an open edge and a seam belongs to the seam.
const right = runs.flatMap(([line, open], r) =>
    spaced(line).map((p, i) => ({ p, open: open && (i > 0 || r === 0) })),
  ),
  edge = [
    ...right,
    { p: [0, top], open: false },
    ...right
      .slice(1)
      .reverse()
      .map(({ p, open }) => ({ p: [-p[0], p[1]], open })),
  ],
  ring = edge.map(({ p }) => p),
  seams = edge.filter(({ open }) => !open).map(({ p }) => p),
  face = Array.from({ length: 46 }, (_, k) => {
    const a = (2 * Math.PI * k) / 46;
    return [0.082 * Math.cos(a), 0.925 + 0.125 * Math.sin(a)];
  });
function within([x, y], shape) {
  let inside = false;
  shape.forEach(([ax, ay], i) => {
    const [bx, by] = shape[(i + 1) % shape.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
      inside = !inside;
  });
  return inside;
}
// Delaunay triangles, adding one point at a time.
function triangulate(points) {
  const all = [...points, [-9, -9], [9, -9], [0, 14]],
    n = points.length;
  const circle = (i, j, k) => {
    const [a, b, c] = [all[i], all[j], all[k]],
      d =
        2 *
        (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])),
      [p, q, r] = [a, b, c].map(([x, y]) => x * x + y * y),
      x = (p * (b[1] - c[1]) + q * (c[1] - a[1]) + r * (a[1] - b[1])) / d,
      y = (p * (c[0] - b[0]) + q * (a[0] - c[0]) + r * (b[0] - a[0])) / d;
    return { t: [i, j, k], x, y, r: (a[0] - x) ** 2 + (a[1] - y) ** 2 };
  };
  let list = [circle(n, n + 1, n + 2)];
  points.forEach(([x, y], i) => {
    const border = new Map(),
      keep = [];
    for (const c of list) {
      if ((x - c.x) ** 2 + (y - c.y) ** 2 >= c.r) {
        keep.push(c);
        continue;
      }
      for (let k = 0; k < 3; k++) {
        const a = c.t[k],
          b = c.t[(k + 1) % 3];
        if (!border.delete(b + "," + a)) border.set(a + "," + b, [a, b]);
      }
    }
    list = keep;
    for (const [a, b] of border.values()) list.push(circle(a, b, i));
  });
  return list.map(({ t }) => t).filter((t) => t.every((v) => v < n));
}
// Points and triangles of one panel, counterclockwise. The outline comes first.
function panel(opening) {
  const points = [...ring, ...opening],
    clear = (p) => points.every((q) => dist(p, q) > STEP * 0.62),
    inside = (p) => within(p, ring) && !(opening.length && within(p, opening)),
    fill = [];
  for (let row = 0; row * STEP * 0.866 < 1.2; row++)
    for (let col = -50; col <= 50; col++) {
      const p = [
        // Tiny offsets keep four points from sharing a circle.
        (col + 0.5 * (row % 2) + 0.16 * (random() - 0.5)) * STEP,
        (row * 0.866 + 0.16 * (random() - 0.5)) * STEP,
      ];
      if (inside(p) && clear(p)) fill.push(p);
    }
  points.push(...fill);
  const faces = triangulate(
    points.map(([x, y]) => [x + 1e-7 * random(), y + 1e-7 * random()]),
  ).filter((t) =>
    inside([0, 1].map((n) => t.reduce((sum, i) => sum + points[i][n], 0) / 3)),
  );
  return { points, faces };
}
const back = panel([]),
  front = panel(face),
  flat = back.points.map(([x, y]) => [x, y, -1]),
  number = front.points.map(([x, y], i) =>
    i < ring.length && !edge[i].open ? i : flat.push([x, y, 1]) - 1,
  ),
  // The back faces the door, so its triangles turn the other way.
  index = [
    ...back.faces.map(([a, b, c]) => [a, c, b]),
    ...front.faces.map((t) => t.map((i) => number[i])),
  ];

// Garment axes. The front of the hoodie looks along ahead.
const across = [Math.sin(YAW), 0, Math.cos(YAW)],
  ahead = [Math.cos(YAW), 0, -Math.sin(YAW)],
  count = flat.length,
  now = new Float64Array(count * 3),
  held = new Uint8Array(count);
flat.forEach(([x, y, side], i) => {
  const away = Math.min(...seams.map((p) => dist(p, [x, y]))),
    puff =
      side *
      (0.026 * Math.sin((Math.min(1, away / 0.09) * Math.PI) / 2) +
        // A slight ripple decides where the folds begin.
        0.012 * Math.sin(80 * x + 4 * y) * Math.min(1, away / 0.05));
  held[i] = Math.hypot(x, y - top) < 0.024;
  for (let k = 0; k < 3; k++)
    now[3 * i + k] =
      hook[k] + across[k] * x + (k === 1) * (y - top) + ahead[k] * puff;
});
// Lengths to keep. Links across each shared side resist bending.
const links = new Map(),
  far = new Map();
for (const t of index)
  for (let k = 0; k < 3; k++) {
    const pair = [t[k], t[(k + 1) % 3]].sort((a, b) => a - b),
      key = pair.join();
    links.set(key, pair);
    if (!far.has(key)) far.set(key, []);
    far.get(key).push(t[(k + 2) % 3]);
  }
const rest = (a, b) =>
    Math.hypot(...[0, 1, 2].map((k) => now[3 * a + k] - now[3 * b + k])),
  joints = [
    ...[...links.values()].map(([a, b]) => [
      a,
      b,
      flat[a][2] === flat[b][2] ? dist(flat[a], flat[b]) : rest(a, b),
      0,
    ]),
    ...[...far.values()]
      .filter((v) => v.length === 2 && v[0] !== v[1])
      .map(([a, b]) => [a, b, rest(a, b), 1]),
  ];
for (let i = joints.length - 1; i > 0; i--) {
  const j = Math.floor(random() * (i + 1));
  [joints[i], joints[j]] = [joints[j], joints[i]];
}
// The stand and shoe rack. Rods are [from, to, radius].
const rods = [
    [[0, 0.3, 0], [0, 1.7, 0], postRadius],
    [...legs.nearest, 0.016],
    [pegs.hoodie.base, pegs.hoodie.tip, 0.0125],
  ],
  rack = [
    [0.116, -1, -0.03],
    [0.53, 0.53, 0.28],
  ];
const before = Float64Array.from(now),
  speed = new Float64Array(count * 3),
  dt = 1 / 60 / SUBSTEPS,
  cells = new Map(),
  cell = (i) => [0, 1, 2].map((k) => Math.floor(now[3 * i + k] / THICK));
const hash = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512;
function push(i, x, y, z, grip) {
  const a = 3 * i;
  now[a] += x;
  now[a + 1] += y;
  now[a + 2] += z;
  // Friction holds back part of the slide.
  for (let k = 0; k < 3; k++) now[a + k] -= (now[a + k] - before[a + k]) * grip;
}
function solids(i, boards) {
  const a = 3 * i;
  for (const [from, to, radius] of rods) {
    const d = [0, 1, 2].map((k) => to[k] - from[k]),
      p = [0, 1, 2].map((k) => now[a + k] - from[k]),
      t = Math.max(
        0,
        Math.min(
          1,
          (d[0] * p[0] + d[1] * p[1] + d[2] * p[2]) /
            (d[0] ** 2 + d[1] ** 2 + d[2] ** 2),
        ),
      ),
      q = p.map((v, k) => v - d[k] * t),
      gap = Math.hypot(...q),
      need = radius + SKIN - gap;
    if (need > 0) push(i, ...q.map((v) => (v / gap) * need), 0.3);
  }
  const [low, high] = rack,
    sides = [0, 1, 2].flatMap((k) => [
      now[a + k] - low[k] + SKIN,
      high[k] + SKIN - now[a + k],
    ]);
  if (sides.every((v) => v > 0)) {
    // Out through the side facing the door, or over the top.
    if (sides[0] < sides[3]) push(i, -sides[0], 0, 0, 0.3);
    else push(i, 0, sides[3], 0, 0.3);
  }
  if (now[a + 1] < SKIN) push(i, 0, SKIN - now[a + 1], 0, 0.5);
  if (now[a + 2] < boards[0]) push(i, 0, 0, boards[0] - now[a + 2], 0.05);
  if (now[a + 2] > boards[1]) push(i, 0, 0, boards[1] - now[a + 2], 0.05);
}
let pairs = [];
function nearby() {
  cells.clear();
  pairs = [];
  for (let i = 0; i < count; i++) {
    const c = cell(i);
    for (let x = -1; x < 2; x++)
      for (let y = -1; y < 2; y++)
        for (let z = -1; z < 2; z++)
          for (const j of cells.get(hash(c[0] + x, c[1] + y, c[2] + z)) ?? []) {
            // Points that start this close are the same piece of cloth.
            if (flat[i][2] === flat[j][2] && dist(flat[i], flat[j]) < 2 * THICK)
              continue;
            pairs.push(i, j);
          }
    const key = hash(...c);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(i);
  }
}
function join(a, b, length, stiffness, only) {
  const wa = held[a] ? 0 : 1,
    wb = held[b] ? 0 : 1;
  if (!(wa + wb)) return;
  const i = 3 * a,
    j = 3 * b,
    x = now[i] - now[j],
    y = now[i + 1] - now[j + 1],
    z = now[i + 2] - now[j + 2],
    d = Math.sqrt(x * x + y * y + z * z) || 1e-9;
  if (only && d >= length) return;
  const s = (stiffness * (length - d)) / d / (wa + wb);
  now[i] += x * s * wa;
  now[i + 1] += y * s * wa;
  now[i + 2] += z * s * wa;
  now[j] -= x * s * wb;
  now[j + 1] -= y * s * wb;
  now[j + 2] -= z * s * wb;
}
const ease = (a, b, t) => {
  t = Math.max(0, Math.min(1, t));
  return a + (b - a) * t * t * (3 - 2 * t);
};
let last = Float64Array.from(now),
  settled = 0;
for (let frame = 1; frame <= FRAMES && !settled; frame++) {
  // The boards close over the first three seconds, then open by 2 cm each.
  const shut = (frame - 10) / 170,
    open = (frame - 200) / 80,
    boards = [
      ease(-0.6, -0.04, shut) - 0.02 * ease(0, 1, open),
      ease(0.75, 0.2, shut) + 0.02 * ease(0, 1, open),
    ],
    drag = 1 - Math.min(0.5, (frame < 300 ? 3 : 8) * dt);
  for (let step = 0; step < SUBSTEPS; step++) {
    before.set(now);
    for (let i = 0; i < count; i++) {
      if (held[i]) continue;
      speed[3 * i + 1] -= 9.81 * dt;
      for (let k = 3 * i; k < 3 * i + 3; k++) now[k] += speed[k] * dt;
    }
    if (step % 4 === 0) nearby();
    for (const [a, b, length, bend] of joints)
      join(a, b, length, bend ? 0.06 : 1);
    for (let i = 0; i < pairs.length; i += 2)
      join(pairs[i], pairs[i + 1], THICK, 0.8, true);
    for (let i = 0; i < count; i++) if (!held[i]) solids(i, boards);
    for (let k = 0; k < now.length; k++)
      speed[k] = ((now[k] - before[k]) / dt) * drag;
  }
  if (frame % 25) continue;
  const moved = flat
      .map((_, i) =>
        Math.hypot(...[0, 1, 2].map((k) => now[3 * i + k] - last[3 * i + k])),
      )
      .sort((a, b) => a - b),
    middle = moved[count >> 1];
  console.log(
    `Frame ${frame}: typical point moved ${(1000 * middle).toFixed(2)} mm`,
  );
  if (frame > 300 && middle < STILL) settled = frame;
  last = Float64Array.from(now);
}
if (!settled) throw Error("The hoodie is still moving. Raise FRAMES.");
// Even out creases narrower than the light map can show.
const near = flat.map(() => new Set());
for (const [a, b] of links.values()) near[a].add(b) && near[b].add(a);
for (let pass = 0; pass < 2; pass++) {
  const from = Float64Array.from(now);
  near.forEach((list, i) => {
    if (held[i]) return;
    for (let k = 0; k < 3; k++) {
      let sum = 0;
      for (const j of list) sum += from[3 * j + k];
      now[3 * i + k] = from[3 * i + k] * 0.5 + (sum / list.size) * 0.5;
    }
  });
}
// Whole tenths of a millimetre keep the file small. The back panel's points come
// first, then the front's. Triangles from front onward belong to the front.
const tenths = (list) => Array.from(list, (v) => Math.round(v * 1e4));
await writeFile(
  out,
  JSON.stringify({
    position: tenths(now),
    flat: tenths(flat.flatMap(([x, y]) => [x, y])),
    back: back.points.length,
    front: 3 * back.faces.length,
    // Turned over, so that the outside is lit.
    index: index.flatMap(([a, b, c]) => [a, c, b]),
  }) + "\n",
);
console.log(`Settled at frame ${settled}. Saved ${count} points to ${out}`);
