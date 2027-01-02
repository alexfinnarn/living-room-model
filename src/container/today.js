// The container as it stands today. Options never change anything in here except
// by cutting holes that they ask for.
import * as T from "three/webgpu";
import {
  ceiling,
  door,
  endRibs,
  floor,
  height,
  length,
  panelsPerSide,
  post,
  proud,
  rail,
  roof,
  sideRibs,
  width,
  windows,
} from "./dimensions.js";
import { corrugated, sheet } from "./sheet.js";

const L = length / 2,
  W = width / 2;

export function createKit(pictures) {
  const plain = (color, more) =>
    new T.MeshStandardMaterial({ color, roughness: 0.8, ...more });
  // Both sides of a wall must stop the sun, or it shines into the container.
  const painted = (map) => plain(0xffffff, { map, shadowSide: T.DoubleSide });
  const kit = {
    steel: plain(0x5a3c36),
    dark: plain(0x17130f),
    zinc: plain(0xa9adad, { roughness: 0.55, metalness: 0.3 }),
    metal: plain(0xbcc3c6, {
      roughness: 0.42,
      metalness: 0.55,
      side: T.DoubleSide,
    }),
    white: plain(0xe9ebeb, { roughness: 0.6 }),
    glass: plain(0x27302f, {
      roughness: 0.08,
      metalness: 0.2,
      transparent: true,
      opacity: 0.86,
    }),
    wood: plain(0x74665a),
    shaded: plain(0x4b4039),
    weathered: plain(0x8f8a82),
    foam: plain(0x7fae90),
    inside: plain(0xd3d6d4, { side: T.BackSide, vertexColors: true }),
    pale: plain(0xc4c8c5),
    planks: plain(0x3d2f29),
    wrap: plain(0xb9bcbf, { roughness: 0.45, metalness: 0.3 }),
    block: plain(0x8d8a84),
    doorSide: painted(pictures.doorSide),
    windowSide: painted(pictures.windowSide),
    blankEnd: painted(pictures.blankEnd),
    cargo: painted(pictures.cargo),
    plywood: painted(pictures.plywood),
  };
  return kit;
}

export function box(parent, material, size, at, name) {
  const mesh = new T.Mesh(new T.BoxGeometry(...size), material);
  mesh.position.set(...at);
  mesh.castShadow = mesh.receiveShadow = true;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}
export function add(parent, geometry, material, name) {
  const mesh = new T.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}
// A board between two points, with its wide side facing `up`.
export function board(
  parent,
  material,
  [thick, wide],
  from,
  to,
  up = [0, 1, 0],
) {
  const a = new T.Vector3(...from),
    b = new T.Vector3(...to),
    along = b.clone().sub(a),
    mesh = box(parent, material, [along.length(), wide, thick], [0, 0, 0]),
    x = along.normalize(),
    y = new T.Vector3(...up)
      .addScaledVector(x, -x.dot(new T.Vector3(...up)))
      .normalize();
  mesh.quaternion.setFromRotationMatrix(
    new T.Matrix4().makeBasis(x, y, x.clone().cross(y)),
  );
  mesh.position.copy(a.add(b).multiplyScalar(0.5));
  return mesh;
}

// The same four walls are used for the steel and for anything laid over them.
// Each maps (across, up, out) to a position, with across running left to right
// as seen from outside.
export const faces = {
  door: { half: L, place: (a, y, o) => [a, y, W + o], sign: 1 },
  window: { half: L, place: (a, y, o) => [-a, y, -W - o], sign: -1 },
  blank: { half: W, place: (a, y, o) => [-L - o, y, a], sign: 1 },
  cargo: { half: W, place: (a, y, o) => [L + o, y, -a], sign: -1 },
};
// Openings that exist today, as holes measured across each face.
export const openings = {
  door: [
    {
      a: [door.x - door.width / 2 + 0.03, door.x + door.width / 2 - 0.03],
      b: [door.bottom, door.bottom + door.height - 0.03],
    },
  ],
  window: windows.map(({ x, bottom, width, height }) => ({
    a: [-x - width / 2 + 0.03, -x + width / 2 - 0.03],
    b: [bottom + 0.03, bottom + height - 0.03],
  })),
  blank: [],
  cargo: [],
};

// Grooves get less light than ridges. `shade` turns a depth, from 0 at the
// bottom of the groove outside to 1 on the ridge, into a brightness.
export function shadeGrooves(geometry, face, ribs, shade) {
  const at = geometry.getAttribute("position"),
    outermost = face === "blank" ? L : W,
    colors = [];
  for (let i = 0; i < at.count; i++) {
    const out = Math.abs(face === "blank" ? at.getX(i) : at.getZ(i)),
      value = shade(1 - (outermost - out) / ribs.depth);
    colors.push(value, value, value);
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
}
function wall(parent, kit, face, material, ribs, cuts) {
  const { half, place } = faces[face],
    geometry = sheet({
      profile: corrugated(ribs, half - post),
      from: rail.bottom,
      to: height - rail.top,
      holes: [...openings[face], ...cuts],
      place,
      uv: (a, y) => [(a + half) / (2 * half), y / height],
    });
  add(parent, geometry, material, face + " wall");
  // Seen from inside, the ridges are grooves.
  const inner = geometry.clone();
  shadeGrooves(inner, face, ribs, (deep) => 1 - 0.38 * deep);
  add(parent, inner, kit.inside, face + " wall, inside").castShadow = false;
}
// A flat piece of a face, showing its part of the picture.
function flat(parent, material, face, [a0, a1], [y0, y1], out, name) {
  const { half, place } = faces[face];
  return add(
    parent,
    sheet({
      profile: [
        [a0, out],
        [a1, out],
      ],
      from: y0,
      to: y1,
      place,
      uv: (a, y) => [(a + half) / (2 * half), y / height],
    }),
    material,
    name,
  );
}

export function buildShell(kit, cuts = {}) {
  const shell = new T.Group();
  shell.name = "shell";
  wall(shell, kit, "door", kit.doorSide, sideRibs, cuts.door ?? []);
  wall(shell, kit, "window", kit.windowSide, sideRibs, cuts.window ?? []);
  wall(shell, kit, "blank", kit.blankEnd, endRibs, cuts.blank ?? []);
  // Posts and rails, with the photo on their outer faces.
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      box(
        shell,
        kit.steel,
        [post, height, post],
        [x * (L - post / 2), height / 2, z * (W - post / 2)],
        "corner post",
      );
  for (const z of [-1, 1]) {
    box(
      shell,
      kit.steel,
      [length - 2 * post, rail.top, 0.06],
      [0, height - rail.top / 2, z * (W - 0.03)],
      "top rail",
    );
    box(
      shell,
      kit.steel,
      [length - 2 * post, rail.bottom - 0.02, 0.06],
      [0, rail.bottom / 2 + 0.01, z * (W - 0.03)],
      "bottom rail",
    );
  }
  box(
    shell,
    kit.steel,
    [0.06, rail.top, width - 2 * post],
    [-L + 0.03, height - rail.top / 2, 0],
    "end rail",
  );
  box(
    shell,
    kit.steel,
    [0.06, 0.1, width - 2 * post],
    [-L + 0.03, 0.13, 0],
    "end sill",
  );
  for (const [face, material] of [
    ["door", kit.doorSide],
    ["window", kit.windowSide],
    ["blank", kit.blankEnd],
  ]) {
    const { half } = faces[face];
    for (const side of [-1, 1])
      flat(
        shell,
        material,
        face,
        [side < 0 ? -half : half - post, side < 0 ? post - half : half],
        [0, height],
        0.002,
        face + " post",
      );
    if (face !== "blank")
      flat(
        shell,
        material,
        face,
        [post - half, half - post],
        [height - rail.top, height],
        0.002,
        face + " rail",
      );
  }
  flat(
    shell,
    kit.windowSide,
    "window",
    [post - L, L - post],
    [0.02, rail.bottom],
    0.002,
    "window rail",
  );
  // Floor, ceiling and the plain inside of the cargo doors.
  box(
    shell,
    kit.planks,
    [length - 0.1, 0.03, width - 0.1],
    [0, floor - 0.015, 0],
    "floor",
  );
  box(
    shell,
    kit.pale,
    [length - 0.1, 0.02, width - 0.1],
    [0, ceiling + 0.01, 0],
    "ceiling",
  );
  for (const z of [-1, 1])
    box(
      shell,
      kit.pale,
      [0.03, height - 0.45, W - 0.2],
      [L - 0.1, height / 2, z * (W / 2 - 0.05)],
      "cargo door, inside",
    );
  box(
    shell,
    kit.dark,
    [0.04, height - 0.2, width - 0.14],
    [L - 0.07, height / 2, 0],
    "cargo door core",
  );
  flat(shell, kit.cargo, "cargo", [-W, W], [0, height], 0.003, "cargo doors");
  buildCargoDoors(shell, kit);
  return shell;
}

function buildCargoDoors(parent, kit) {
  // Lock rods, read from the flattened photo of this end.
  for (const z of [0.585, 0.169, -0.177, -0.592]) {
    const rod = add(
      parent,
      new T.CylinderGeometry(0.017, 0.017, 2.7, 10),
      kit.zinc,
      "lock rod",
    );
    rod.position.set(L + 0.035, 1.45, z);
    for (const y of [0.25, 0.99, 1.89, 2.64])
      box(
        parent,
        kit.zinc,
        [0.035, y > 2 || y < 0.5 ? 0.13 : 0.05, 0.075],
        [L + 0.02, y, z],
      );
  }
  for (const [z, turn] of [
    [0.585, 1],
    [0.169, 1],
    [-0.177, -1],
    [-0.592, -1],
  ])
    box(
      parent,
      kit.zinc,
      [0.025, 0.03, 0.27],
      [L + 0.05, 0.63, z + turn * 0.13],
    );
  for (const z of [-1, 1])
    for (const y of [0.24, 1.04, 1.84, 2.62])
      box(
        parent,
        kit.steel,
        [0.05, 0.06, 0.14],
        [L + 0.01, y, z * (W - 0.1)],
        "hinge",
      );
}

export function buildDoor(parent, kit) {
  const frame = new T.Group(),
    { x, bottom, width: w, height: h, leaf } = door,
    out = W + proud,
    deep = proud + sideRibs.depth + 0.05,
    middle = out - deep / 2,
    side = (w - leaf) / 2;
  frame.name = "door frame";
  parent.add(frame);
  for (const s of [-1, 1]) {
    box(
      frame,
      kit.wood,
      [0.03, h, deep],
      [x + s * (w / 2 - 0.015), bottom + h / 2, middle],
    );
    box(
      frame,
      kit.white,
      [side, h, 0.03],
      [x + s * (w / 2 - side / 2 + 0.002), bottom + h / 2, out],
    );
  }
  // White liners between the casing and the wall.
  for (const s of [-1, 1])
    box(
      frame,
      kit.white,
      [side - 0.034, h - 0.06, deep - 0.01],
      [x + s * (leaf / 2 + (side - 0.034) / 2), bottom + h / 2, middle - 0.005],
    );
  box(
    frame,
    kit.white,
    [w + 0.004, 0.064, deep + 0.006],
    [x, bottom + h - 0.03, middle],
  );
  box(
    frame,
    kit.weathered,
    [w + 0.2, 0.03, 0.1],
    [x, bottom + h + 0.015, out - 0.01],
    "drip board",
  );
  box(
    frame,
    kit.white,
    [w, 0.04, deep + 0.03],
    [x, bottom + 0.005, middle],
    "door sill",
  );
  // The leaf turns on its right side, seen from outside, and opens inward.
  const swing = new T.Group(),
    tall = h - 0.08,
    glass = [0.5, 1.6];
  swing.name = "door leaf";
  swing.position.set(x + leaf / 2, bottom + 0.03, out - 0.06);
  parent.add(swing);
  const edge = (leaf - glass[0]) / 2;
  for (const s of [0, 1])
    box(
      swing,
      kit.white,
      [edge, tall, 0.044],
      [-edge / 2 - s * (leaf - edge), tall / 2, 0],
    );
  box(swing, kit.white, [glass[0], 0.25, 0.044], [-leaf / 2, 0.125, 0]);
  box(
    swing,
    kit.white,
    [glass[0], tall - glass[1] - 0.25, 0.044],
    [-leaf / 2, (tall + glass[1] + 0.25) / 2, 0],
  );
  box(
    swing,
    kit.glass,
    [glass[0], glass[1], 0.012],
    [-leaf / 2, 0.25 + glass[1] / 2, 0],
  ).castShadow = false;
  for (const y of [0.92, 1.06])
    box(swing, kit.zinc, [0.05, 0.05, 0.13], [0.07 - leaf, y, 0]);
  return swing;
}

export function buildWindows(parent, kit) {
  for (const { x, bottom, width: w, height: h } of windows) {
    const group = new T.Group(),
      out = -W - proud,
      deep = proud + sideRibs.depth + 0.04,
      z = out + deep / 2,
      y = bottom + h / 2,
      bar = 0.055;
    group.name = "window";
    parent.add(group);
    // Silver tape over the box that carries the window.
    for (const s of [-1, 1]) {
      box(
        group,
        kit.wrap,
        [0.03, h + 0.04, deep - 0.02],
        [x + s * (w / 2 + 0.005), y, z + 0.01],
        "window wrap",
      );
      box(
        group,
        kit.wrap,
        [w + 0.04, 0.03, deep - 0.02],
        [x, y + s * (h / 2 + 0.005), z + 0.01],
        "window wrap",
      );
      box(
        group,
        kit.white,
        [bar, h, 0.05],
        [x + (s * (w - bar)) / 2, y, out + 0.02],
      );
      box(
        group,
        kit.white,
        [w, bar, 0.05],
        [x, y + (s * (h - bar)) / 2, out + 0.02],
      );
    }
    box(group, kit.white, [0.05, h, 0.04], [x, y, out + 0.025]);
    box(
      group,
      kit.glass,
      [w - bar, h - bar, 0.01],
      [x, y, out + 0.03],
    ).castShadow = false;
  }
}

// Height of the top of the rafters at a distance from the centre line.
export const rafterTop = (z) =>
  height + roof.rise - Math.tan(roof.slope) * Math.abs(z);

export function buildRoof(kit) {
  const group = new T.Group(),
    { slope, rafter, purlin, panel, gap } = roof,
    cos = Math.cos(slope),
    sin = Math.sin(slope),
    along = panelsPerSide * panel[0],
    reach = gap / 2 + panel[1] * cos;
  group.name = "roof";
  // Plates on top of the long sides carry the rafters.
  for (const s of [-1, 1])
    board(
      group,
      kit.shaded,
      [0.038, 0.184],
      [-L - 0.27, height - 0.005, s * (W + 0.021)],
      [L + 0.27, height - 0.005, s * (W + 0.021)],
    ).name = "roof plate";
  const ends = [-along / 2 + 0.03, along / 2 - 0.03],
    places = [];
  for (let x = -roof.spacing * 10; x < L + 0.01; x += roof.spacing)
    places.push(x);
  for (const x of [...places, ...ends])
    for (const s of [-1, 1]) {
      const at = (z, drop) => [x, rafterTop(z) - drop, s * z];
      board(
        group,
        kit.wood,
        rafter,
        at(0.02, rafter[1] / 2 / cos),
        at(reach - 0.03, rafter[1] / 2 / cos),
      ).name = "rafter";
      // A stub stands up at the end of each rafter, along the eave.
      box(
        group,
        kit.weathered,
        [0.038, 0.13, 0.03],
        [x, rafterTop(reach) + 0.02, s * (reach + 0.012)],
        "eave stub",
      );
    }
  for (const s of [-1, 1]) {
    const normal = [0, cos, s * sin];
    for (let i = 0; i < roof.purlins; i++) {
      const d = 0.09 + (i * (panel[1] - 0.16)) / (roof.purlins - 1),
        z = gap / 2 + d * cos,
        y = rafterTop(z) + (purlin[0] / 2) * cos;
      board(
        group,
        kit.wood,
        [purlin[1], purlin[0]],
        [-along / 2, y, s * (z + (sin * purlin[0]) / 2)],
        [along / 2, y, s * (z + (sin * purlin[0]) / 2)],
        normal,
      ).name = "purlin";
    }
    // Metal panels: a raised rib every 9 in.
    const points = [],
      step = panel[0] / 4;
    for (let a = -along / 2; a < along / 2 - 1e-6; a += step)
      points.push(
        [a, roof.rib],
        [a + 0.025, roof.rib],
        [a + 0.05, 0],
        [a + step - 0.025, 0],
      );
    points.push([along / 2, roof.rib]);
    const lift = purlin[0] + 0.003;
    const metal = add(
      group,
      sheet({
        profile: points,
        from: 0,
        to: panel[1],
        place: (a, d, o) => {
          const z = gap / 2 + d * cos;
          return [
            a,
            rafterTop(z) + (lift + o) * cos,
            s * (z + sin * (lift + o)),
          ];
        },
      }),
      kit.metal,
      "roof metal",
    );
    metal.userData.panels = panelsPerSide;
    // Ridge cap over the gap between the two slopes.
    add(
      group,
      sheet({
        profile: [
          [-along / 2, 0],
          [along / 2, 0],
        ],
        from: 0,
        to: roof.cap,
        place: (a, d) => {
          const z = d * cos;
          return [a, rafterTop(z) + (lift + roof.rib + 0.004) / cos, s * z];
        },
      }),
      kit.metal,
      "ridge cap",
    );
  }
  // Plywood gables, foam blocks at the peak and the short post at each end.
  for (const e of [-1, 1]) {
    const low = e < 0 ? 2.72 : height + 0.03,
      top = (z) => rafterTop(z) - 0.015,
      shape = new T.Shape([
        new T.Vector2(-W + 0.03, low),
        new T.Vector2(W - 0.03, low),
        new T.Vector2(W - 0.03, top(W)),
        new T.Vector2(0, top(0)),
        new T.Vector2(-W + 0.03, top(W)),
      ]),
      ply = new T.ShapeGeometry(shape);
    const uv = ply.getAttribute("uv");
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) + W) / 1.0, (uv.getY(i) - 2.7) / 0.42);
    ply.rotateY((e * Math.PI) / 2);
    ply.translate(e * (e < 0 ? L + 0.012 : L - 0.05), 0, 0);
    add(group, ply, kit.plywood, "gable");
    const inner = ply.clone();
    inner.setIndex([...ply.index.array].reverse());
    add(group, inner, kit.plywood, "gable, back");
    const x = e * (along / 2 - 0.05);
    box(
      group,
      kit.weathered,
      [0.038, 0.55, 0.089],
      [x, rafterTop(0) - 0.36, 0],
      "end post",
    );
    box(
      group,
      kit.wood,
      [0.3, 0.05, 0.089],
      [x - e * 0.15, rafterTop(0) - 0.62, 0],
    );
    box(
      group,
      kit.foam,
      [0.04, 0.11, 0.14],
      [x + e * 0.06, rafterTop(0) + 0.01, 0],
      "foam",
    );
    for (const s of [-1, 1]) {
      const foam = box(
        group,
        kit.foam,
        [0.035, 0.12, 0.24],
        [x + e * 0.055, rafterTop(0.2) - 0.03, s * 0.2],
        "foam",
      );
      foam.rotation.x = s * slope;
    }
  }
  board(
    group,
    kit.wood,
    [0.038, 0.089],
    [L - 0.02, height + 0.05, -W + 0.1],
    [L - 0.02, height + 0.05, W - 0.1],
  ).name = "gable tie";
  box(
    group,
    kit.weathered,
    [0.089, 0.038, 2.5],
    [-L - 0.045, 2.7, 0],
    "gable shelf",
  );
  return group;
}

// Boards along the bottom edge, where framing for the siding would start.
export function buildBaseBoards(kit) {
  const group = new T.Group();
  group.name = "base boards";
  const z = W + 0.045;
  for (const [a, b] of [
    [-L - 0.02, -0.55],
    [0.12, L - 0.16],
  ])
    box(
      group,
      kit.weathered,
      [b - a, 0.038, 0.089],
      [(a + b) / 2, 0.125, z],
      "base board",
    );
  box(
    group,
    kit.weathered,
    [0.089, 0.038, width + 0.12],
    [-L - 0.045, 0.18, 0],
    "base board",
  );
  return group;
}

// Steel angles screwed to the ridges, ready to hold framing. Read from the
// flattened photos, as [across the face, height].
export const brackets = {
  door: [
    [-5.7, 2.63],
    [-5.7, 1.79],
    [-5.69, 0.95],
    [-3.47, 2.6],
    [-3.43, 1.78],
    [-3.4, 0.94],
    [-2.62, 1.78],
    [-2.55, 0.94],
    [-0.74, 2.59],
    [-0.7, 1.77],
    [-0.62, 0.94],
    [3.4, 2.61],
    [3.42, 1.78],
    [3.71, 0.95],
    [5.68, 2.62],
    [5.67, 1.78],
    [5.68, 0.94],
  ],
  window: [
    [-5.69, 2.62],
    [-5.69, 1.79],
    [-5.68, 0.98],
    [-5.68, 0.17],
    [-4.02, 2.62],
    [-4.58, 1.79],
    [-3.96, 0.98],
    [-3.15, 2.61],
    [-3.16, 1.79],
    [-3.16, 0.98],
    [-2.6, 0.16],
    [-0.64, 2.61],
    [-0.64, 1.78],
    [-0.07, 0.98],
    [-0.08, 0.16],
    [0.19, 2.61],
    [0.2, 1.78],
    [0.2, 0.98],
    [0.2, 0.16],
    [2.95, 2.62],
    [2.95, 1.8],
    [2.68, 0.98],
    [2.68, 0.16],
    [3.78, 2.62],
    [3.5, 0.98],
    [4.6, 1.8],
    [5.74, 2.62],
    [5.74, 1.8],
    [5.74, 0.99],
    [5.74, 0.17],
  ],
  blank: [
    [-0.88, 1.83],
    [0.88, 1.84],
    [-0.885, 1.02],
    [0.885, 1.02],
    [-0.88, 0.23],
    [0.96, 0.23],
  ],
};
export function buildBrackets(kit) {
  const group = new T.Group();
  group.name = "brackets";
  const each = new T.BoxGeometry(0.07, 0.05, 0.004),
    foot = new T.BoxGeometry(0.07, 0.004, 0.05);
  each.translate(0, 0.025, 0.004);
  foot.translate(0, 0, 0.027);
  const total = Object.values(brackets).flat().length;
  for (const part of [each, foot]) {
    const mesh = new T.InstancedMesh(part, kit.zinc, total),
      at = new T.Matrix4();
    let i = 0;
    for (const [face, list] of Object.entries(brackets))
      for (const [a, y] of list) {
        const { place } = faces[face],
          turn = { door: 0, window: Math.PI, blank: -Math.PI / 2 }[face];
        at.makeRotationY(turn).setPosition(...place(a, y - 0.025, 0.001));
        mesh.setMatrixAt(i++, at);
      }
    mesh.castShadow = true;
    mesh.name = "bracket";
    group.add(mesh);
  }
  return group;
}
