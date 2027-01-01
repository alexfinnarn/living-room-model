// Cut cloth from a flat pattern, let it fall and save the shape it settles into.
// Run through scene.mjs, which has the input format.
import { writeFile } from "node:fs/promises";

const dist = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
const ease = (a, b, t) => {
  t = Math.max(0, Math.min(1, t));
  return a + (b - a) * t * t * (3 - 2 * t);
};
function within([x, y], shape) {
  let inside = false;
  shape.forEach(([ax, ay], i) => {
    const [bx, by] = shape[(i + 1) % shape.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
      inside = !inside;
  });
  return inside;
}
// Evenly spaced points round a closed shape, with the side each one is on.
const around = (shape, step) =>
  shape.flatMap((a, side) => {
    const b = shape[(side + 1) % shape.length],
      count = Math.max(1, Math.round(dist(a, b) / step));
    return Array.from({ length: count }, (_, k) => ({
      p: [0, 1].map((n) => a[n] + ((b[n] - a[n]) * k) / count),
      side,
      corner: k === 0,
    }));
  });
// Delaunay triangles, adding one point at a time.
function triangulate(points) {
  const n = points.length,
    [low, high] = [Math.min, Math.max].map((pick) =>
      [0, 1].map((k) => points.reduce((v, p) => pick(v, p[k]), points[0][k])),
    ),
    wide = 20 * Math.max(high[0] - low[0], high[1] - low[1]),
    all = [
      ...points,
      [low[0] - wide, low[1] - wide],
      [high[0] + wide, low[1] - wide],
      [low[0], high[1] + wide],
    ];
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
export function settle(input, say = () => {}) {
  const {
    outline,
    layers = 1,
    open = [],
    hole = [],
    spacing: STEP = 0.02,
    thickness: THICK = 0.8 * STEP,
    origin = [0, 0, 0],
    yaw = 0,
    lying = false,
    pins = [],
    shapes = [],
    floor,
    gather,
    quality = 20,
    frames: FRAMES = 900,
    smooth = 2,
  } = input;
  const SKIN = 0.004,
    STILL = 0.0004,
    dt = 1 / 60 / quality;
  if (!(outline?.length >= 3))
    throw Error("Give an outline of 3 or more points");
  if (![1, 2].includes(layers)) throw Error("layers is 1 or 2");
  if (THICK > 0.9 * STEP) throw Error("thickness must be below 0.9 of spacing");
  for (const s of shapes)
    if (!(s.rod && s.radius > 0) && !s.box && !(s.sphere && s.radius > 0))
      throw Error("Each shape is a rod, box or sphere: " + JSON.stringify(s));
  const turn = outline.reduce((sum, [x, y], i) => {
    const [a, b] = outline[(i + 1) % outline.length];
    return sum + x * b - a * y;
  }, 0);
  if (turn <= 0) throw Error("List the outline counterclockwise");
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const edge = around(outline, STEP),
    ring = edge.map(({ p }) => p),
    last = outline.length - 1,
    // The corner between an open side and a sewn one is sewn.
    sewn = edge.map(
      ({ side, corner }) =>
        layers === 2 &&
        !(
          open.includes(side) &&
          (!corner || open.includes(side ? side - 1 : last))
        ),
    ),
    seams = ring.filter((_, i) => sewn[i]),
    left = Math.min(...ring.map((p) => p[0])),
    right = Math.max(...ring.map((p) => p[0])),
    base = Math.min(...ring.map((p) => p[1])),
    top = Math.max(...ring.map((p) => p[1]));
  // Points and triangles of one layer. The outline comes first.
  function cut(opening) {
    const points = [...ring, ...opening],
      inside = (p) => within(p, ring) && !(opening[0] && within(p, opening));
    for (let row = 0; base + row * STEP * 0.866 < top; row++)
      for (let col = 0; left + (col - 1) * STEP < right; col++) {
        const p = [
          // Tiny offsets keep four points from sharing a circle.
          left + (col + 0.5 * (row % 2) + 0.16 * (random() - 0.5)) * STEP,
          base + (row * 0.866 + 0.16 * (random() - 0.5)) * STEP,
        ];
        if (inside(p) && points.every((q) => dist(p, q) > STEP * 0.62))
          points.push(p);
      }
    const faces = triangulate(
      points.map((p) => p.map((v) => v + 1e-7 * random())),
    ).filter((t) =>
      inside(
        [0, 1].map((n) => t.reduce((sum, i) => sum + points[i][n], 0) / 3),
      ),
    );
    return { points, faces };
  }
  const opening = around(hole, STEP).map(({ p }) => p),
    first = cut(layers === 1 ? opening : []),
    second = layers === 2 ? cut(opening) : { points: [], faces: [] },
    side = layers === 2 ? -1 : 0,
    flat = first.points.map(([x, y]) => [x, y, side]),
    number = second.points.map(([x, y], i) =>
      i < ring.length && sewn[i] ? i : flat.push([x, y, 1]) - 1,
    ),
    // The back layer faces the other way, so its triangles turn over.
    index = [
      ...first.faces.map(([a, b, c]) => (layers === 2 ? [a, c, b] : [a, b, c])),
      ...second.faces.map((t) => t.map((i) => number[i])),
    ],
    count = flat.length;
  const across = [Math.cos(yaw), 0, -Math.sin(yaw)],
    ahead = [Math.sin(yaw), 0, Math.cos(yaw)],
    along = lying ? ahead.map((v) => -v) : [0, 1, 0],
    out = lying ? [0, 1, 0] : ahead,
    now = new Float64Array(count * 3),
    held = new Uint8Array(count),
    onSeam = new Uint8Array(count);
  flat.forEach(([x, y, face], i) => {
    onSeam[i] = i < ring.length && sewn[i] ? 1 : 0;
    const away = seams.length
        ? Math.min(...seams.map((p) => dist(p, [x, y])))
        : Infinity,
      // Layers start apart. A slight ripple decides where the folds begin.
      puff =
        face * 1.3 * STEP * Math.sin((Math.min(1, away / 0.09) * Math.PI) / 2) +
        0.3 * STEP * Math.sin(80 * x + 4 * y) * Math.min(1, away / 0.05);
    held[i] = pins.some(([a, b, r]) => dist([a, b], [x, y]) <= r) ? 1 : 0;
    for (let k = 0; k < 3; k++)
      now[3 * i + k] = origin[k] + across[k] * x + along[k] * y + out[k] * puff;
  });
  pins.forEach((pin, i) => {
    if (!flat.some((p) => dist(pin, p) <= pin[2]))
      throw Error(`Pin ${i + 1} holds no cloth. Move it or widen it`);
  });
  if (!pins.length && floor === undefined && !shapes.length)
    throw Error("Nothing holds the cloth. Give pins, shapes or a floor");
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
      ...[...links.values()].map(([a, b]) => [a, b, dist(flat[a], flat[b]), 1]),
      ...[...far.values()]
        .filter((v) => v.length === 2 && v[0] !== v[1])
        .map(([a, b]) => [a, b, rest(a, b), 0.06]),
    ];
  for (let i = joints.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [joints[i], joints[j]] = [joints[j], joints[i]];
  }
  const before = Float64Array.from(now),
    speed = new Float64Array(count * 3);
  function push(i, x, y, z, grip) {
    const a = 3 * i;
    now[a] += x;
    now[a + 1] += y;
    now[a + 2] += z;
    // Friction holds back part of the slide.
    for (let k = 0; k < 3; k++)
      now[a + k] -= (now[a + k] - before[a + k]) * grip;
  }
  // Move a point out of a solid thing by the shortest way.
  function leave(i, { rod, sphere, box, radius }) {
    const a = 3 * i;
    if (box) {
      let least = Infinity,
        axis = 0,
        move = 0;
      for (let k = 0; k < 3; k++)
        for (const s of [-1, 1]) {
          const wall = s < 0 ? box[0][k] - SKIN : box[1][k] + SKIN,
            deep = s * (wall - now[a + k]);
          if (deep <= 0) return;
          if (deep < least) [least, axis, move] = [deep, k, s * deep];
        }
      return push(i, ...[0, 1, 2].map((k) => (k === axis ? move : 0)), 0.3);
    }
    const [from, to] = rod ?? [sphere, sphere],
      d = to.map((v, k) => v - from[k]),
      p = from.map((v, k) => now[a + k] - v),
      size = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1,
      t = (d[0] * p[0] + d[1] * p[1] + d[2] * p[2]) / size,
      q = p.map((v, k) => v - d[k] * Math.max(0, Math.min(1, t))),
      gap = Math.hypot(...q) || 1e-9,
      need = radius + SKIN - gap;
    if (need > 0) push(i, ...q.map((v) => (v / gap) * need), 0.3);
  }
  function boards(i, frame) {
    // Two boards close over three seconds, then back off by 2 cm each.
    const { direction: d, between } = gather,
      a = 3 * i,
      size = Math.hypot(...d),
      at = [0, 1, 2].reduce((s, k) => s + (d[k] / size) * now[a + k], 0),
      back = 0.02 * ease(0, 1, (frame - 200) / 80);
    between.forEach((goal, n) => {
      const s = n ? 1 : -1,
        wall = ease(goal + s * 0.6, goal, (frame - 10) / 170) + s * back,
        over = s * (at - wall);
      if (over > 0) push(i, ...d.map((v) => (-s * over * v) / size), 0.05);
    });
  }
  const cells = new Map(),
    hash = (x, y, z) => x * 73856093 + y * 19349663 + z * 83492791;
  let pairs = [];
  function nearby() {
    cells.clear();
    pairs = [];
    for (let i = 0; i < count; i++) {
      const c = [0, 1, 2].map((k) => Math.floor(now[3 * i + k] / THICK));
      for (let x = -1; x < 2; x++)
        for (let y = -1; y < 2; y++)
          for (let z = -1; z < 2; z++)
            for (const j of cells.get(hash(c[0] + x, c[1] + y, c[2] + z)) ??
              []) {
              // Points that start this close are the same piece of cloth.
              const joined =
                flat[i][2] === flat[j][2] || onSeam[i] || onSeam[j];
              if (joined && dist(flat[i], flat[j]) < 2 * THICK) continue;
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
  let previous = Float64Array.from(now),
    settled = 0;
  const calm = gather ? 300 : 100;
  say(`${count} points`);
  for (let frame = 1; frame <= FRAMES && !settled; frame++) {
    const drag = 1 - Math.min(0.5, (frame < calm ? 3 : 8) * dt);
    for (let step = 0; step < quality; step++) {
      before.set(now);
      for (let i = 0; i < count; i++) {
        if (held[i]) continue;
        speed[3 * i + 1] -= 9.81 * dt;
        for (let k = 3 * i; k < 3 * i + 3; k++) now[k] += speed[k] * dt;
      }
      if (step % 4 === 0) nearby();
      for (const [a, b, length, stiffness] of joints)
        join(a, b, length, stiffness);
      for (let i = 0; i < pairs.length; i += 2)
        join(pairs[i], pairs[i + 1], THICK, 0.8, true);
      for (let i = 0; i < count; i++) {
        if (held[i]) continue;
        if (gather) boards(i, frame);
        for (const shape of shapes) leave(i, shape);
        const low = floor + SKIN - now[3 * i + 1];
        if (low > 0) push(i, 0, low, 0, 0.5);
      }
      for (let k = 0; k < now.length; k++)
        speed[k] = ((now[k] - before[k]) / dt) * drag;
    }
    if (frame % 25) continue;
    const moved = flat
        .map((_, i) =>
          Math.hypot(
            ...[0, 1, 2].map((k) => now[3 * i + k] - previous[3 * i + k]),
          ),
        )
        .sort((a, b) => a - b),
      middle = moved[count >> 1];
    say(`Frame ${frame}: typical point moved ${(1000 * middle).toFixed(2)} mm`);
    if (!Number.isFinite(middle)) throw Error("The cloth blew up");
    if (frame > calm && middle < STILL) settled = frame;
    previous = Float64Array.from(now);
  }
  if (!settled) throw Error("The cloth is still moving. Raise frames");
  const stretch = [...links.values()]
    .map(([a, b]) => rest(a, b) / dist(flat[a], flat[b]) - 1)
    .sort((a, b) => a - b)
    .at(Math.floor(links.size * 0.95));
  // Even out creases too narrow for a light map to show.
  const near = flat.map(() => new Set());
  for (const [a, b] of links.values()) near[a].add(b) && near[b].add(a);
  for (let pass = 0; pass < smooth; pass++) {
    const from = Float64Array.from(now);
    near.forEach((list, i) => {
      if (held[i]) return;
      for (let k = 0; k < 3; k++) {
        let sum = 0;
        for (const j of list) sum += from[3 * j + k];
        now[3 * i + k] = 0.5 * from[3 * i + k] + (0.5 * sum) / list.size;
      }
      for (const shape of shapes) leave(i, shape);
    });
  }
  const normal = new Float64Array(count * 3);
  for (const [a, b, c] of index) {
    const [u, v] = [b, c].map((j) =>
        [0, 1, 2].map((k) => now[3 * j + k] - now[3 * a + k]),
      ),
      n = [0, 1, 2].map(
        (k) =>
          u[(k + 1) % 3] * v[(k + 2) % 3] - u[(k + 2) % 3] * v[(k + 1) % 3],
      );
    for (const j of [a, b, c])
      for (let k = 0; k < 3; k++) normal[3 * j + k] += n[k];
  }
  // Give the front layer its own points on the seams, so that both layers can lie
  // flat side by side. Shared normals keep the seam smooth.
  const made = { position: [], normal: [], flat: [], uv: [], index: [] },
    copies = new Map(),
    [wide, tall] = [right - left, top - base];
  index.forEach((t, n) => {
    const front = n >= first.faces.length ? 1 : 0;
    for (const i of t) {
      const key = 2 * i + front;
      if (!copies.has(key)) {
        copies.set(key, copies.size);
        const p = [0, 1, 2].map((k) => now[3 * i + k]),
          m = [0, 1, 2].map((k) => normal[3 * i + k]),
          size = Math.hypot(...m) || 1,
          [x, y] = flat[i];
        made.position.push(...p.map((v) => +v.toFixed(4)));
        made.normal.push(...m.map((v) => +(v / size).toFixed(3)));
        made.flat.push(
          +(x + front * (wide + 0.1)).toFixed(4),
          +y.toFixed(4),
          0,
        );
        made.uv.push(
          +((x - left) / wide).toFixed(4),
          +((y - base) / tall).toFixed(4),
        );
      }
      made.index.push(copies.get(key));
    }
  });
  return {
    ...made,
    front: 3 * first.faces.length * (layers - 1),
    settled,
    stretch,
  };
}
async function run(input) {
  if (!input.out) throw Error('Name the file to save as "out"');
  const { settled, stretch, ...cloth } = settle(input, console.log);
  await writeFile(input.out, JSON.stringify(cloth) + "\n");
  console.log(
    `Settled at frame ${settled}. Saved ${cloth.position.length / 3} points to ${input.out}`,
  );
  console.log(
    `Most of the cloth stretched less than ${(100 * Math.max(0, stretch)).toFixed(1)}%.` +
      (stretch > 0.05 ? " Raise quality if it looks too long." : ""),
  );
}
export const command = {
  about: "Let cloth hang or fall, from a flat pattern",
  takes: [1],
  input: true,
  run,
  help: `scene cloth - let cloth hang or fall, from a flat pattern

Usage: node scene.mjs cloth <input.json>

  {
    "out": "cloth.json",
    "outline": [[x, y], ...],  the flat shape, counterclockwise
    "layers": 2,               1 is a sheet. 2 is two layers sewn at the edges
    "open": [0, 4],            sides left unsewn, such as a hem and cuffs. Side 0
                               runs from the first outline point to the second
    "hole": [[x, y], ...],     an opening in the front layer, such as a hood's
    "pins": [[x, y, radius]],  spots on the pattern that stay where they start
    "origin": [0, 1.2, 0],     where the pattern's 0,0 starts
    "yaw": 0,                  turn about the vertical. At 0 the front faces +Z
    "lying": false,            true starts it flat, with its front up
    "shapes": [                solid things it can touch
      { "rod": [[x, y, z], [x, y, z]], "radius": 0.02 },
      { "box": [[x, y, z], [x, y, z]] },
      { "sphere": [x, y, z], "radius": 0.1 }],
    "floor": 0,
    "gather": { "direction": [1, 0, 0], "between": [-0.1, 0.1] },
    "spacing": 0.02            distance between points
  }
Only out, outline and something to hold the cloth are needed.

gather presses the cloth between two boards while it falls, then lets go. Use it
when the real thing hangs in tight folds. Start the cloth clear of every shape.

Also optional: quality (20), more keeps cloth from stretching. frames (900), the
limit before it gives up. thickness (0.8 of spacing), the gap between layers.
smooth (2), passes that soften narrow creases.

Prints how far a typical point moved every 25 frames, and saves nothing unless
the cloth comes to rest. Try a spacing of 0.03 first. It takes a few seconds. A
garment at 0.015 takes a minute or two.

The file has position, normal, uv and index for Three.js, and flat for keeping a
light map in few pieces (see: help pieces). Indices from "front" on belong to the
front layer. Both layers face outward. A single sheet shows one side only, unless
its material is double-sided.

Example:
  node scene.mjs cloth towel.json`,
};
