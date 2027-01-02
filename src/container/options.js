// What could change. Each option only adds parts, and lists the holes it needs
// in the steel, so that today's container is always there to go back to.
import * as T from "three/webgpu";
import {
  coop,
  course,
  door,
  endRibs,
  floor,
  framing,
  height,
  length,
  post,
  rail,
  roof,
  sideRibs,
  sidingDepth,
  width,
  windows,
} from "./dimensions.js";
import { battened, lapped, sheet } from "./sheet.js";
import { add, board, box, faces, rafterTop, shadeGrooves } from "./today.js";

const L = length / 2,
  W = width / 2;

export const choices = {
  finish: {
    label: "Finish",
    values: {
      none: { name: "As is" },
      paint: { name: "Painted" },
      vinyl: { name: "Vinyl siding" },
    },
  },
  color: {
    label: "Color",
    values: {
      white: { name: "White", color: 0xe8e8e3 },
      cream: { name: "Cream", color: 0xd9ccab },
      sage: { name: "Sage", color: 0x8d9a82 },
      green: { name: "Green", color: 0x0b7245 },
      slate: { name: "Slate blue", color: 0x5d7080 },
      red: { name: "Barn red", color: 0x7d2b24 },
    },
  },
  boards: {
    label: "Boards",
    values: { lap: { name: "Lap" }, vertical: { name: "Vertical" } },
  },
  coop: {
    label: "Coop",
    values: { off: { name: "Off" }, on: { name: "On" } },
  },
  light: {
    label: "Light",
    values: { cloudy: { name: "Cloudy" }, sunny: { name: "Sunny" } },
  },
};
export const today = {
  finish: "none",
  color: "white",
  boards: "lap",
  coop: "off",
  light: "cloudy",
};

// Reads "finish=vinyl&coop=on". Anything unknown falls back to today.
export function parse(text) {
  const given = new URLSearchParams(text);
  return Object.fromEntries(
    Object.entries(choices).map(([key, { values }]) => {
      const value = given.get(key);
      return [key, Object.hasOwn(values, value ?? "") ? value : today[key]];
    }),
  );
}

const span = (middle, size, less = 0) => [
  middle - size / 2 + less,
  middle + size / 2 - less,
];
export function cutsFor(state) {
  if (state.coop !== "on") return {};
  const { hatch, nests } = coop;
  return {
    window: [
      {
        a: span(-hatch.x, hatch.width),
        b: [hatch.bottom, hatch.bottom + hatch.height],
      },
    ],
    door: [
      {
        a: span(nests.x, nests.width, 0.04),
        b: [nests.bottom + 0.04, nests.bottom + nests.height - 0.04],
      },
    ],
  };
}

// Whether siding, and the framing behind it, covers the steel.
export const clad = (state) => state.finish === "vinyl";

// Distance from the centre line at which siding meets the rafters.
const under = (y) =>
  Math.max(
    0,
    (rafterTop(0) - roof.rafter[1] / Math.cos(roof.slope) - y) /
      Math.tan(roof.slope),
  );
const gable = (a) =>
    rafterTop(a) - roof.rafter[1] / Math.cos(roof.slope) - 0.005,
  low = 0.1,
  eave = gable(W + framing),
  reach = { x: L + framing, z: W + framing };
// The walls to cover: how far each runs, and from what height to what height.
// At the cargo end the siding stops level with the steel. The cargo doors stay
// usable, so that end is only covered above them.
const sided = {
  door: { across: [-reach.x, L], from: low, to: eave },
  window: { across: [-L, reach.x], from: low, to: eave },
  blank: { across: [-reach.z, reach.z], from: low, to: gable },
  cargo: { across: [-W, W], from: height + 0.02, to: gable },
};
// The area of each in square metres with its openings left in, and the lengths
// of its bottom and of its top edge.
export function sidingAreas() {
  return Object.entries(sided).map(([face, { across, from, to }]) => {
    const steps = 2000,
      step = (across[1] - across[0]) / steps;
    let area = 0,
      base = 0,
      edge = 0;
    for (let i = 0; i < steps; i++) {
      const a = across[0] + (i + 0.5) * step,
        tall = (typeof to === "function" ? to(a) : to) - from;
      if (tall <= 0) continue;
      area += tall * step;
      base += step;
      edge += typeof to === "function" ? step / Math.cos(roof.slope) : step;
    }
    return { face, area, base, edge };
  });
}

// Paint covers the outside of the steel, so it only changes materials. The
// wood, the glass door, the windows and the galvanized lock rods stay bare.
export function paintKit(kit, state) {
  if (state.finish !== "paint") return kit;
  const paint = new T.MeshStandardMaterial({
    color: choices.color.values[state.color].color,
    ...{ roughness: 0.5, shadowSide: T.DoubleSide },
  });
  return {
    ...kit,
    ...{ paint, steel: paint, doorSide: paint, windowSide: paint },
    ...{ blankEnd: paint, cargo: paint },
  };
}
export function buildPaint(kit, painted, shell) {
  const group = new T.Group(),
    { paint } = painted;
  group.name = "paint";
  if (!paint) return group;
  // The frame is solid, and its inner faces are not painted.
  for (const mesh of shell.children)
    if (
      /post|rail|sill/.test(mesh.name) &&
      mesh.geometry.type === "BoxGeometry"
    ) {
      const { x, z } = mesh.position;
      mesh.material = [x > 0, x < 0, false, false, z > 0, z < 0].map((outer) =>
        outer ? paint : kit.steel,
      );
    }
  const ridged = paint.clone();
  ridged.vertexColors = true;
  for (const [face, ribs] of [
    ["door", sideRibs],
    ["window", sideRibs],
    ["blank", endRibs],
  ]) {
    const mesh = shell.getObjectByName(face + " wall");
    shadeGrooves(mesh.geometry, face, ribs, (high) => 0.68 + 0.32 * high);
    mesh.material = ridged;
    // The edges of the frame that show beside the grooves.
    const { half, place } = faces[face],
      edge = (wide, tall, a, y) =>
        box(
          group,
          paint,
          face === "blank"
            ? [ribs.depth, tall, wide]
            : [wide, tall, ribs.depth],
          place(a, y, -ribs.depth / 2),
          "painted edge",
        );
    for (const side of [-1, 1])
      edge(0.004, height - 0.02, side * (half - post), height / 2);
    for (const y of [rail.bottom, height - rail.top])
      edge(2 * (half - post), 0.004, 0, y);
  }
  const shaded = paint.clone();
  shaded.color.multiplyScalar(0.55);
  // The photo showed the folds and seals of the cargo doors. Paint hides the
  // photo, so give them a shape. Heights were read from the flattened photo.
  for (const z of [-1, 1]) {
    for (const y of [0.37, 0.56, 1.1, 1.34, 1.57, 1.84, 2.5]) {
      const [wide, middle] = [W - 0.27, z * (W / 2 - 0.03)];
      box(
        group,
        paint,
        [0.012, 0.07, wide],
        [L + 0.008, y, middle],
        "door fold",
      );
      box(
        group,
        shaded,
        [0.006, 0.02, wide],
        [L + 0.006, y - 0.043, middle],
        "door fold",
      );
    }
    box(
      group,
      kit.dark,
      [0.004, 2.5, 0.035],
      [L + 0.005, 1.43, z * (W - 0.075)],
      "door seal",
    );
  }
  box(group, kit.dark, [0.004, 2.5, 0.02], [L + 0.005, 1.43, 0], "door seal");
  return group;
}

export function buildSiding(kit, state) {
  const group = new T.Group(),
    { color } = choices.color.values[state.color];
  group.name = "siding";
  if (!clad(state)) return group;
  const material = new T.MeshStandardMaterial({
      ...{ color, roughness: 0.62, shadowSide: T.DoubleSide },
    }),
    vertical = state.boards === "vertical",
    cuts = cutsFor(state);
  if (!vertical) material.map = lapShade();
  const cover = (face, out) => {
    const { place } = faces[face],
      {
        across: [left, right],
        from,
        to: top,
      } = sided[face],
      sloped = typeof top === "function",
      whole = face === "window" ? windows : face === "door" ? [door] : [],
      holes = sloped
        ? []
        : [
            // Around the frames, and then whatever the other options cut.
            ...whole.map((o) => ({
              a: span(face === "window" ? -o.x : o.x, o.width, 0.01),
              b: [o.bottom - 0.02, o.bottom + o.height],
            })),
            ...(cuts[face] ?? []),
          ];
    const geometry = vertical
      ? sheet({
          profile: battened(left, right, 0.3, 0.05, sidingDepth),
          from,
          to: top,
          holes,
          place: (a, y, o) => place(a, y, out + o),
        })
      : sheet({
          profile: lapped(from, sloped ? top(0) : top, course, sidingDepth),
          from: sloped ? (y) => Math.max(left, -under(y)) : left,
          to: sloped ? (y) => Math.min(right, under(y)) : right,
          holes: holes.map(({ a, b }) => ({ a: b, b: a })),
          place: (y, a, o) => place(a, y, out + o),
          uv: (y) => [0, (y - from) / course],
          flip: true,
        });
    add(group, geometry, material, face + " siding");
  };
  // It sits just clear of the framing, whose boards would otherwise show.
  for (const face of ["door", "window", "blank"]) cover(face, framing + 0.004);
  cover("cargo", 0.03);

  const trim = kit.white,
    face = framing + sidingDepth;
  const tall = eave - low,
    half = (eave + low) / 2,
    strip = (size, at) => box(group, trim, size, at, "corner trim");
  for (const z of [-1, 1]) {
    for (const x of [-(L + face - 0.045), L - 0.04])
      strip([0.09, tall, 0.022], [x, half, z * (W + face)]);
    strip([0.022, tall, 0.09], [-(L + face), half, z * (W + face - 0.045)]);
    // Closes the open end of the framing beside the cargo doors.
    strip([0.022, tall, face + 0.01], [L - 0.006, half, z * (W + face / 2)]);
  }
  for (const { x, bottom, width: w, height: h } of windows)
    for (const s of [-1, 1]) {
      const z = -(W + face + 0.004);
      box(
        group,
        trim,
        [0.06, h + 0.12, 0.02],
        [x + s * (w / 2 + 0.03), bottom + h / 2, z],
        "window trim",
      );
      box(
        group,
        trim,
        [w, 0.06, 0.02],
        [x, bottom + h / 2 + s * (h / 2 + 0.03), z],
        "window trim",
      );
    }
  return group;
}

// Darker just below each overlap, where a real board sits in shadow.
function lapShade() {
  const size = 64,
    data = new Uint8Array(size * 4);
  for (let i = 0; i < size; i++) {
    const near = Math.max(0, 1 - (size - 1 - i) / 9);
    data.set([...Array(3).fill(255 * (1 - 0.5 * near)), 255], 4 * i);
  }
  return tile(data, 1, size);
}
function tile(data, across, up) {
  const map = new T.DataTexture(data, across, up);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 16;
  map.colorSpace = T.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}
function wire() {
  // Half-inch mesh is too fine to draw, so each square stands for about 2 in.
  const size = 64,
    data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      data.set(
        [200, 204, 206, x % 32 < 3 || y % 32 < 3 ? 255 : 0],
        4 * (y * size + x),
      );
  const map = tile(data, size, size);
  return new T.MeshStandardMaterial({
    ...{ map, transparent: true, depthWrite: false, side: T.DoubleSide },
    roughness: 0.6,
  });
}
// A wire panel from one corner along two edges.
function panel(parent, material, corner, u, v) {
  const at = (s, t) => corner.map((c, i) => c + s * u[i] + t * v[i]),
    geometry = new T.BufferGeometry(),
    [w, h] = [u, v].map((d) => Math.hypot(...d) / 0.1);
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [...at(0, 0), ...at(1, 0), ...at(1, 1), ...at(0, 1)],
      3,
    ),
  );
  geometry.setAttribute(
    "uv",
    new T.Float32BufferAttribute([0, 0, w, 0, w, h, 0, h], 2),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.computeVertexNormals();
  add(parent, geometry, material, "wire").castShadow = false;
}

export function buildCoop(kit, state, groundAt) {
  const group = new T.Group();
  group.name = "coop";
  if (state.coop !== "on") return group;
  const { hatch, run, nests, partition } = coop,
    covered = clad(state) ? framing + sidingDepth : 0,
    wallAt = -(W + covered),
    mesh = wire(),
    straw = new T.MeshStandardMaterial({ color: 0xa88c56, roughness: 1 });

  // Hatch for the hens: a lined opening, a door that slides up, and a ramp.
  const middle = hatch.bottom + hatch.height / 2;
  for (const s of [-1, 1]) {
    const deep = covered + 0.1,
      z = wallAt + deep / 2 - 0.02;
    box(
      group,
      kit.white,
      [0.05, hatch.height + 0.1, deep],
      [hatch.x + s * (hatch.width / 2 + 0.01), middle, z],
      "hatch frame",
    );
    box(
      group,
      kit.white,
      [hatch.width + 0.07, 0.05, deep],
      [hatch.x, middle + s * (hatch.height / 2 + 0.01), z],
      "hatch frame",
    );
  }
  box(
    group,
    kit.wood,
    [hatch.width + 0.06, hatch.height + 0.04, 0.018],
    [hatch.x, hatch.bottom + hatch.height * 1.5 + 0.06, wallAt - 0.03],
    "hatch door",
  );
  const foot = wallAt - 1.15,
    foothold = groundAt(hatch.x, foot),
    top = hatch.bottom - 0.01;
  board(
    group,
    kit.wood,
    [0.025, 0.3],
    [hatch.x, top, wallAt - 0.02],
    [hatch.x, foothold, foot],
    [1, 0, 0],
  ).name = "ramp";
  for (let i = 1; i < 8; i++) {
    const t = i / 8;
    box(
      group,
      kit.weathered,
      [0.28, 0.018, 0.03],
      [
        hatch.x,
        top + (foothold - top) * t + 0.022,
        wallAt - 0.02 + (foot - wallAt) * t,
      ],
      "cleat",
    );
  }

  // Fenced run under the windows' side, roofed with wire.
  const [x0, x1] = run.x,
    far = wallAt - run.depth,
    posts = 4;
  for (let i = 0; i < posts; i++) {
    const x = x0 + ((x1 - x0) * i) / (posts - 1);
    for (const z of i === 0 || i === posts - 1
      ? [far, (far + wallAt) / 2, wallAt - 0.05]
      : [far]) {
      const low = groundAt(x, z) - 0.1;
      box(
        group,
        kit.wood,
        [0.089, run.height - low, 0.089],
        [x, (run.height + low) / 2, z],
        "run post",
      );
    }
    box(
      group,
      kit.wood,
      [0.038, 0.089, run.depth],
      [x, run.height - 0.045, (far + wallAt) / 2],
      "run rafter",
    );
  }
  for (const z of [far, wallAt - 0.03])
    box(
      group,
      kit.wood,
      [x1 - x0 + 0.09, 0.089, 0.038],
      [(x0 + x1) / 2, run.height - 0.045, z],
      "run rail",
    );
  const low = -0.2,
    tall = run.height - low;
  panel(group, mesh, [x0, low, far], [x1 - x0, 0, 0], [0, tall, 0]);
  for (const x of [x0, x1])
    panel(group, mesh, [x, low, far], [0, 0, run.depth], [0, tall, 0]);
  panel(
    group,
    mesh,
    [x0, run.height + 0.005, far],
    [x1 - x0, 0, 0],
    [0, 0, run.depth],
  );

  // Nest boxes, reached from outside under a hinged lid.
  const out = W + covered,
    { x, bottom, width: w, height: h, depth } = nests;
  // Line the opening through the steel and any framing.
  const lining = covered + 0.06,
    through = out - lining / 2;
  for (const s of [-1, 1]) {
    box(
      group,
      kit.wood,
      [0.02, h, lining],
      [x + s * (w / 2 - 0.03), bottom + h / 2, through],
      "nest lining",
    );
    box(
      group,
      kit.wood,
      [w - 0.04, 0.02, lining],
      [x, bottom + h / 2 + s * (h / 2 - 0.03), through],
      "nest lining",
    );
  }
  box(
    group,
    kit.wood,
    [w, 0.02, depth],
    [x, bottom + 0.01, out + depth / 2],
    "nest box",
  );
  box(
    group,
    kit.wood,
    [w, h - 0.1, 0.02],
    [x, bottom + (h - 0.1) / 2, out + depth - 0.01],
    "nest box",
  );
  for (let i = 0; i <= 4; i++) {
    const side = new T.Shape([
      new T.Vector2(0, 0),
      new T.Vector2(depth, 0),
      new T.Vector2(depth, h - 0.1),
      new T.Vector2(0, h),
    ]);
    const geometry = new T.ExtrudeGeometry(side, {
      depth: 0.018,
      bevelEnabled: false,
    });
    geometry.rotateY(-Math.PI / 2);
    geometry.translate(x - w / 2 + 0.018 + (i * (w - 0.018)) / 4, bottom, out);
    add(group, geometry, kit.wood, "nest box");
  }
  board(
    group,
    kit.metal,
    [0.012, w + 0.1],
    [x, bottom + h + 0.02, out - 0.01],
    [x, bottom + h - 0.1, out + depth + 0.05],
    [1, 0, 0],
  ).name = "nest lid";
  for (let i = 0; i < 4; i++)
    box(
      group,
      straw,
      [(w - 0.1) / 4, 0.06, depth - 0.05],
      [x - w / 2 + ((i + 0.5) * w) / 4, bottom + 0.05, out + depth / 2],
      "nest straw",
    );

  // Inside: bedding, perches, and a wire wall that keeps the far end for storage.
  const from = -L + 0.1,
    inner = W - 0.06;
  box(
    group,
    straw,
    [partition - from, 0.05, 2 * inner],
    [(from + partition) / 2, floor + 0.025, 0],
    "bedding",
  );
  [0.45, 0.75, 1.05].forEach((y, i) =>
    box(
      group,
      kit.wood,
      [0.089, 0.038, 2 * inner],
      [-4.6 - i * 0.38, floor + y, 0],
      "perch",
    ),
  );
  const gate = 0.45,
    roofline = 2.3;
  for (const s of [-1, 1]) {
    for (const z of [gate, inner - 0.02])
      box(
        group,
        kit.wood,
        [0.089, roofline, 0.038],
        [partition, floor + roofline / 2, s * z],
        "partition post",
      );
    panel(
      group,
      mesh,
      [partition, floor, s * gate],
      [0, 0, s * (inner - gate)],
      [0, roofline, 0],
    );
  }
  box(
    group,
    kit.wood,
    [0.089, 0.038, 2 * inner],
    [partition, floor + roofline, 0],
    "partition rail",
  );

  // Simple hens, mainly to show scale.
  const feather = new T.MeshStandardMaterial({
      color: 0x6e3c24,
      roughness: 0.9,
    }),
    comb = new T.MeshStandardMaterial({ color: 0xa3231c, roughness: 0.7 });
  for (const [hx, hz, turn] of [
    [0.3, wallAt - 1.9, 0.6],
    [1.9, wallAt - 2.2, 2.4],
    [-0.9, wallAt - 1.1, -1],
    [-1.6, 0.4, 1.9],
  ]) {
    const hen = new T.Group(),
      ball = new T.SphereGeometry(1, 14, 10);
    hen.name = "hen";
    const part = (material, size, at) => {
      const p = add(hen, ball, material);
      p.scale.set(...size);
      p.position.set(...at);
      return p;
    };
    part(feather, [0.16, 0.115, 0.105], [0, 0.24, 0]);
    part(feather, [0.06, 0.1, 0.06], [0.13, 0.34, 0]).rotation.z = -0.35;
    part(feather, [0.045, 0.042, 0.04], [0.17, 0.43, 0]);
    part(feather, [0.1, 0.1, 0.035], [-0.16, 0.32, 0]).rotation.z = 0.6;
    part(comb, [0.03, 0.022, 0.008], [0.17, 0.475, 0]);
    part(
      kit.foam.clone(),
      [0.022, 0.008, 0.01],
      [0.22, 0.425, 0],
    ).material.color.set(0xc79a3a);
    for (const s of [-1, 1])
      box(hen, comb, [0.012, 0.15, 0.012], [0, 0.075, s * 0.04]).material =
        straw;
    const inside = Math.abs(hz) < W;
    hen.position.set(hx, inside ? floor + 0.05 : groundAt(hx, hz), hz);
    hen.rotation.y = turn;
    group.add(hen);
  }
  return group;
}
