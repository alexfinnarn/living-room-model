// Hang the clothes by the entry door and save their settled shape.
// Each garment is sewn from grids of points, then falls from its hook as cloth.
// Everything here is in metres. X runs along the TV wall toward the entry door,
// Y points up and Z points out from the wall.
import { mkdir, writeFile } from "node:fs/promises";
import { packCloth } from "../../src/cloth.js";
import { entryHooks, mediaStand, sx, sz } from "../../src/dimensions.js";
const spacing = 0.0125,
  thickness = 0.011,
  step = 1 / 900,
  tau = 2 * Math.PI;
const mix = (a, b, t) => a + (b - a) * t,
  smooth = (t) => ((t = Math.min(1, Math.max(0, t))), t * t * (3 - 2 * t));
// Hooks 1, 3 and 4 along the rail. The cap has the second one.
const hook = (i) => [
  (entryHooks.firstX + i * entryHooks.spacing) * sx,
  entryHooks.hookY,
  0.1,
];
// Solid neighbours as [min corner, max corner]. They match src/scene/media-wall.js.
const boxes = [
  [
    [1.05 * sx, 1.394, 0],
    [2.01 * sx, 1.476, 0.08 * sz],
  ],
  [
    [0.75 * sx, mediaStand.height, 0],
    [1.024 * sx, 1.56, 0.1745 * sz],
  ],
  [
    [-0.77 * sx, 0, 0],
    [
      mediaStand.width / 2 - mediaStand.x * sx + 0.002,
      mediaStand.height + 0.004,
      (2.2 - mediaStand.z) * sz + mediaStand.depth / 2 + 0.005,
    ],
  ],
  [
    [0, 0, 0],
    [2.55 * sx, 0.108, 0.028 * sz],
  ],
];
// The cap as [centre, radii].
const cap = [
  [1.394 * sx, 1.335, 0.182 * sz],
  [0.12 * sx, 0.125, 0.112 * sz],
];
// Points of every garment share these lists.
const rest = [],
  owner = [],
  links = [],
  seams = [];
function link(a, b, compliance) {
  const d = Math.hypot(...rest[a].map((v, k) => v - rest[b][k]));
  links.push([a, b, d, compliance]);
}
// A grid of points. Closed grids wrap around like a sleeve.
function panel(garment, name, cols, rows, closed, shape) {
  const { bend, across = bend } = garment,
    first = rest.length,
    at = (i, j) => first + j * cols + (closed ? (i + cols) % cols : i),
    inside = (i, j) => j >= 0 && j < rows && (closed || (i >= 0 && i < cols));
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      rest.push(shape(i / (closed ? cols : cols - 1), j / (rows - 1)));
      owner.push(garment.id);
    }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      for (const [u, v, compliance] of [
        [1, 0, 0],
        [0, 1, 0],
        [1, 1, 2e-5],
        [-1, 1, 2e-5],
        [2, 0, across],
        [0, 2, bend],
        [4, 0, across * 3],
        [0, 4, bend * 3],
      ])
        if (inside(i + u, j + v)) link(at(i, j), at(i + u, j + v), compliance);
  const part = { name, first, cols, rows, closed, at };
  garment.parts.push(part);
  return part;
}
// Sew points to the nearest points of another panel.
function sew(points, part, closed = false) {
  // Stay below the last row so that the two edges overlap.
  const all = Array.from({ length: part.cols * (part.rows - 1) }, (_, i) => i);
  const near = points.map((p) => {
    const nearest = all
      .map((i) => [
        Math.hypot(...rest[p].map((v, k) => v - rest[part.first + i][k])),
        part.first + i,
      ])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 3);
    for (const [, i] of nearest) link(p, i, 0);
    return nearest.map(([d, i]) => [i, 1 / (d + 1e-4)]);
  });
  seams.push({ points, near, part, closed });
}
const count = (length) => Math.round(length / spacing);
// A top, worn upright and facing +Z, with the base of the neck at the origin.
function top(name, options) {
  const {
      band = 0.96,
      chest,
      length,
      sleeve,
      wrist,
      hood,
      collar,
      open,
    } = options,
    garment = { ...options, id: garments.length, name, parts: [] },
    half = chest / 5.1,
    deep = chest / 8.2;
  // Half width, half depth and height, from the hem to the neck.
  const outline = (v) => {
    // The last rows run along the shoulders.
    const shoulder = Math.max(0, (v - 0.84) / 0.16),
      side = Math.min(1, v / 0.84);
    return [
      mix(half * mix(band, 1, smooth(v * 9 - 0.6)), 0.082, shoulder),
      mix(deep, 0.075, smooth(shoulder)),
      mix(mix(-length, -0.05, side), 0, shoulder),
    ];
  };
  const body = panel(
    garment,
    "body",
    count(chest),
    count(length),
    !open,
    (u, v) => {
      // The zip runs down the front, where the grid starts and ends.
      const a = open ? mix(0.03, 0.97, u) * tau : u * tau,
        [w, d, y] = outline(v);
      return [w * Math.sin(a), y, d * Math.cos(a)];
    },
  );
  for (const side of [-1, 1]) {
    const root = [side * half * 0.97, -0.19, 0],
      along = [side * 0.42, -0.907];
    const arm = panel(
      garment,
      "sleeve",
      count(0.42),
      count(sleeve),
      true,
      (u, v) => {
        const a = -u * tau,
          r =
            mix(0.42, wrist * 1.25, v ** 0.8) / tau -
            (0.25 * wrist * smooth((v - 0.88) / 0.05)) / tau,
          s = r * Math.sin(a),
          // The armhole is cut on a slant so that it lies along the body.
          l = v * sleeve - (1 - v) ** 3 * 2 * side * s;
        return [
          root[0] + along[0] * l - along[1] * s,
          root[1] + along[1] * l + along[0] * s,
          r * Math.cos(a),
        ];
      },
    );
    sew(
      Array.from({ length: arm.cols }, (_, i) => arm.at(i, 0)),
      body,
      true,
    );
  }
  if (hood) {
    const part = panel(
      garment,
      "hood",
      count(0.66),
      count(0.3),
      false,
      (u, v) => {
        const a = mix(0.05, 0.95, u) * Math.PI,
          b = v * Math.PI * 0.5;
        return [
          -0.098 * Math.cos(a),
          hood * Math.sin(a) ** 0.8 * Math.cos(b) ** 0.75,
          0.07 -
            (0.02 + 0.2 * Math.sin(b) ** 0.8) * Math.sin(a) ** 0.9 +
            0.06 * Math.sin(b) ** 4 * Math.sin(a),
        ];
      },
    );
    sew(
      Array.from({ length: part.cols }, (_, i) => part.at(i, part.rows - 1)),
      body,
    );
    garment.hang = [0, hood * 0.86, -0.072];
  }
  if (collar) {
    const part = panel(
      garment,
      "collar",
      count(0.48),
      count(collar),
      false,
      (u, v) => {
        const a = mix(0.05, 0.95, u) * tau;
        return [
          (0.082 - 0.006 * v) * Math.sin(a),
          v * collar,
          (0.075 - 0.006 * v) * Math.cos(a),
        ];
      },
    );
    sew(
      Array.from({ length: part.cols }, (_, i) => part.at(i, 0)),
      body,
    );
    garment.hang = [0, collar * 0.9, -0.07];
  }
  garment.end = rest.length;
  garments.push(garment);
}
const garments = [];
// Listed in the order they were hung, so later ones lie on top.
top("shell", {
  hook: hook(3),
  yaw: 2.75,
  start: 0,
  chest: 1,
  length: 0.52,
  sleeve: 0.45,
  wrist: 0.24,
  hood: 0.2,
  bend: 4e-3,
});
top("puffer", {
  hook: hook(2),
  yaw: 3.6,
  start: 1.6,
  chest: 1.06,
  length: 0.62,
  sleeve: 0.5,
  wrist: 0.24,
  collar: 0.075,
  open: true,
  bend: 5e-3,
  across: 3e-4,
});
top("hoodie", {
  hook: hook(0),
  yaw: 2.3,
  start: 3.2,
  chest: 1.04,
  length: 0.66,
  sleeve: 0.6,
  wrist: 0.2,
  hood: 0.33,
  band: 0.86,
  bend: 7e-3,
});
const total = +(process.argv[2] ?? 7),
  n = rest.length,
  pos = new Float64Array(n * 3),
  old = new Float64Array(n * 3),
  vel = new Float64Array(n * 3),
  pinned = new Int8Array(n);
for (const g of garments) {
  // Start clear of the wall, turned to face the way it hangs.
  const c = Math.cos(g.yaw),
    s = Math.sin(g.yaw),
    turn = ([x, y, z]) => [x * c + z * s, y, z * c - x * s],
    hang = turn(g.hang);
  g.from = [g.hook[0], g.hook[1] + 0.03, 0.75];
  g.pins = [];
  for (let i = g.parts[0].first; i < g.end; i++) {
    turn(rest[i]).forEach((v, k) => (pos[i * 3 + k] = v - hang[k] + g.from[k]));
    if (Math.hypot(...rest[i].map((v, k) => v - g.hang[k])) < 0.026) {
      pinned[i] = 1;
      g.pins.push([i, ...[0, 1, 2].map((k) => pos[i * 3 + k] - g.from[k])]);
    }
  }
  if (!g.pins.length) throw Error("Nothing holds the " + g.name);
}
old.set(pos);
// Grid of cells that finds nearby points of cloth.
const cells = 1 << 16,
  head = new Int32Array(cells),
  next = new Int32Array(n),
  key = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & 65535,
  cell = (v) => Math.floor(v / thickness);
function separate(active) {
  head.fill(-1);
  for (let i = 0; i < n; i++) {
    if (!active[owner[i]]) continue;
    const k = key(cell(pos[i * 3]), cell(pos[i * 3 + 1]), cell(pos[i * 3 + 2]));
    next[i] = head[k];
    head[k] = i;
  }
  for (let i = 0; i < n; i++) {
    if (!active[owner[i]]) continue;
    const a = i * 3,
      x = cell(pos[a]),
      y = cell(pos[a + 1]),
      z = cell(pos[a + 2]);
    for (let u = x - 1; u <= x + 1; u++)
      for (let v = y - 1; v <= y + 1; v++)
        for (let w = z - 1; w <= z + 1; w++)
          for (let j = head[key(u, v, w)]; j >= 0; j = next[j]) {
            if (j <= i) continue;
            const b = j * 3,
              dx = pos[a] - pos[b],
              dy = pos[a + 1] - pos[b + 1],
              dz = pos[a + 2] - pos[b + 2],
              d2 = dx * dx + dy * dy + dz * dz;
            if (d2 >= thickness * thickness || d2 < 1e-14) continue;
            let limit = thickness;
            if (owner[i] === owner[j]) {
              const p = rest[i],
                q = rest[j],
                r = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
              // Neighbours in the same cloth may be this close.
              if (r < thickness * 1.6) limit = Math.min(limit, r * 0.8);
            }
            const d = Math.sqrt(d2);
            if (d >= limit) continue;
            const wa = pinned[i] ? 0 : 1,
              wb = pinned[j] ? 0 : 1;
            if (!(wa + wb)) continue;
            const push = (limit - d) / d / (wa + wb);
            for (let k = 0; k < 3; k++) {
              const e = k === 0 ? dx : k === 1 ? dy : dz,
                // Cloth grips cloth, which holds the folds.
                slip =
                  0.15 * (pos[a + k] - old[a + k] - pos[b + k] + old[b + k]);
              pos[a + k] += wa * (e * push - slip * 0.5);
              pos[b + k] -= wb * (e * push - slip * 0.5);
            }
          }
  }
}
function collide(i) {
  const a = i * 3,
    gap = thickness / 2;
  let hit = false;
  if (pos[a + 2] < gap) {
    pos[a + 2] = gap;
    hit = true;
  }
  for (const [lo, hi] of boxes) {
    let best = Infinity,
      axis = 0,
      to = 0;
    for (let k = 0; k < 3 && best > 0; k++) {
      const v = pos[a + k];
      if (v <= lo[k] - gap || v >= hi[k] + gap) best = -1;
      else {
        // Leave through the front or the sides, never through the wall.
        if (k !== 2 && v - lo[k] + gap < best) {
          best = v - lo[k] + gap;
          axis = k;
          to = lo[k] - gap;
        }
        if (hi[k] + gap - v < best) {
          best = hi[k] + gap - v;
          axis = k;
          to = hi[k] + gap;
        }
      }
    }
    if (best <= 0) continue;
    pos[a + axis] = to;
    hit = true;
  }
  const e = [0, 1, 2].map((k) => (pos[a + k] - cap[0][k]) / (cap[1][k] + gap)),
    r = Math.hypot(...e);
  if (r < 1) {
    for (let k = 0; k < 3; k++)
      pos[a + k] = cap[0][k] + (e[k] / r) * (cap[1][k] + gap);
    hit = true;
  }
  if (hit)
    for (let k = 0; k < 3; k++) pos[a + k] -= 0.3 * (pos[a + k] - old[a + k]);
}
// Shuffle the links so that the solver favours no direction.
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
for (let i = links.length - 1; i > 0; i--) {
  const j = Math.floor(random() * (i + 1));
  [links[i], links[j]] = [links[j], links[i]];
}
const ends = Int32Array.from(links.flatMap((l) => [l[0], l[1]])),
  lengths = Float64Array.from(links, (l) => l[2]),
  give = Float64Array.from(links, (l) => l[3] / (step * step) / 1000);
for (let t = 0, tick = 0; t < total; t += step, tick++) {
  const active = garments.map((g) => t >= g.start),
    // Settle quickly toward the end.
    drag = Math.exp(-step * (t > total - 1.2 ? 9 : 1.6));
  for (let i = 0; i < n; i++) {
    if (!active[owner[i]] || pinned[i]) continue;
    for (let k = 0; k < 3; k++) {
      const a = i * 3 + k;
      vel[a] = Math.max(-4, Math.min(4, vel[a] * drag));
      if (k === 1) vel[a] -= 9.81 * step;
      old[a] = pos[a];
      pos[a] += vel[a] * step;
    }
  }
  for (const g of garments) {
    const s = smooth((t - g.start) / 1.1);
    for (const [i, ...offset] of g.pins)
      for (let k = 0; k < 3; k++) {
        old[i * 3 + k] = pos[i * 3 + k];
        // Gather the cloth where the hook holds it.
        pos[i * 3 + k] =
          mix(g.from[k], g.hook[k], s) + offset[k] * mix(1, 0.75, s);
      }
  }
  for (let l = 0; l < lengths.length; l++) {
    const i = ends[l * 2],
      j = ends[l * 2 + 1];
    if (!active[owner[i]]) continue;
    const wa = pinned[i] ? 0 : 1,
      wb = pinned[j] ? 0 : 1;
    if (!(wa + wb)) continue;
    const a = i * 3,
      b = j * 3,
      dx = pos[a] - pos[b],
      dy = pos[a + 1] - pos[b + 1],
      dz = pos[a + 2] - pos[b + 2],
      d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9,
      s = (lengths[l] - d) / d / (wa + wb + give[l]);
    pos[a] += wa * s * dx;
    pos[a + 1] += wa * s * dy;
    pos[a + 2] += wa * s * dz;
    pos[b] -= wb * s * dx;
    pos[b + 1] -= wb * s * dy;
    pos[b + 2] -= wb * s * dz;
  }
  if (tick % 2 === 0) separate(active);
  for (let i = 0; i < n; i++) {
    if (!active[owner[i]] || pinned[i]) continue;
    collide(i);
    for (let k = 0; k < 3; k++)
      vel[i * 3 + k] = (pos[i * 3 + k] - old[i * 3 + k]) / step;
  }
}
// Relax creases that are finer than the light map can show.
for (let pass = 0; pass < 4; pass++) {
  const from = pos.slice();
  for (const { parts } of garments)
    for (const { cols, rows, closed, at } of parts)
      for (let j = 1; j < rows - 1; j++)
        for (let i = closed ? 0 : 1; i < (closed ? cols : cols - 1); i++)
          for (let k = 0; k < 3; k++) {
            const v = (p) => from[p * 3 + k],
              around =
                v(at(i - 1, j)) +
                v(at(i + 1, j)) +
                v(at(i, j - 1)) +
                v(at(i, j + 1));
            pos[at(i, j) * 3 + k] = mix(v(at(i, j)), around / 4, 0.5);
          }
}
// Close the seams by laying each sewn edge just outside the cloth it was sewn to.
const settled = pos.slice(),
  spot = (i) => [0, 1, 2].map((k) => settled[i * 3 + k]);
function outward({ first, cols, rows, at }, p) {
  const i = (p - first) % cols,
    j = Math.floor((p - first) / cols),
    [a, b, c, d] = [
      at(Math.max(0, i - 1), j),
      at(Math.min(cols - 1, i + 1), j),
      at(i, Math.max(0, j - 1)),
      at(i, Math.min(rows - 1, j + 1)),
    ].map(spot),
    u = b.map((v, k) => v - a[k]),
    w = d.map((v, k) => v - c[k]),
    out = [0, 1, 2].map(
      (k) => u[(k + 1) % 3] * w[(k + 2) % 3] - u[(k + 2) % 3] * w[(k + 1) % 3],
    ),
    size = Math.hypot(...out);
  return out.map((v) => v / size);
}
for (const { points, near, part, closed } of seams) {
  // Tuck the covered edge under.
  for (let i = 0; i < part.cols && !closed; i++) {
    const p = part.at(i, part.rows - 1),
      out = outward(part, p);
    for (let k = 0; k < 3; k++) pos[p * 3 + k] = spot(p)[k] - 0.002 * out[k];
  }
  let edge = near.map((around) => {
    const sum = around.reduce((t, [, w]) => t + w, 0),
      lifted = around.map(([i]) => {
        const out = outward(part, i);
        return spot(i).map((v, k) => v + 0.005 * out[k]);
      });
    return [0, 1, 2].map(
      (k) => around.reduce((t, [, w], i) => t + lifted[i][k] * w, 0) / sum,
    );
  });
  // Even out the steps between the points it was sewn to.
  const last = edge.length - 1;
  for (let pass = 0; pass < 4; pass++)
    edge = edge.map((p, i) => {
      if (!closed && (i === 0 || i === last)) return p;
      const a = edge[i ? i - 1 : last],
        b = edge[i < last ? i + 1 : 0];
      return p.map((v, k) => mix(v, (a[k] + b[k]) / 2, 0.5));
    });
  points.forEach((p, i) => edge[i].forEach((v, k) => (pos[p * 3 + k] = v)));
}
await mkdir("src/cloth", { recursive: true });
for (const g of garments) {
  const bytes = packCloth(g.parts, pos);
  await writeFile("src/cloth/" + g.name + ".bin", bytes);
  const box = [0, 1, 2].map((k) => {
    const all = [];
    for (let i = g.parts[0].first; i < g.end; i++) all.push(pos[i * 3 + k]);
    return [Math.min(...all), Math.max(...all)].map((v) => v.toFixed(3));
  });
  console.log(
    `${g.name}: ${g.end - g.parts[0].first} points, X ${box[0].join(" to ")}, Y ${box[1].join(" to ")}, Z ${box[2].join(" to ")}`,
  );
}
