import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import * as T from "three";
import {
  measure,
  project,
  solve,
} from "../.agents/skills/refine-3d-scene/scripts/measure-photo.mjs";
import { settle } from "../.agents/skills/refine-3d-scene/scripts/cloth.mjs";
import { share } from "../.agents/skills/refine-3d-scene/scripts/screen-share.mjs";
import {
  ruler,
  view,
} from "../.agents/skills/refine-3d-scene/scripts/flatten-photo.mjs";
import {
  moments,
  serve,
  sharpness,
} from "../.agents/skills/refine-3d-scene/scripts/video-frames.mjs";
import {
  fit,
  onto,
  solve as solveRows,
} from "../.agents/skills/refine-3d-scene/scripts/straighten-photo.mjs";
import {
  countPieces,
  unwrapFlat,
} from "../.agents/skills/refine-3d-scene/scripts/light-pieces.mjs";
import { unwrapUVs } from "three/addons/utils/unwrapUVs.js";
const image = { width: 961, height: 1280 },
  // Position, yaw, pitch, roll and focal length of an invented photo.
  truth = [0.6, 1.4, 2.7, 0.24, -0.16, 0.02, Math.log(980)];
const see = (world) => ({
  world,
  pixel: project(truth, world, image).slice(0, 2),
});
// A screen 1.218 x 0.685 m on a wall, and a shelf standing 0.3 m in front.
const screen = [
  [-0.609, 0.65, 0],
  [0.609, 0.65, 0],
  [0.609, 1.335, 0],
  [-0.609, 1.335, 0],
].map(see);
const shelf = {
  name: "shelf height",
  plane: { point: [0, 0, 0.3], normal: [0, 0, 1] },
  pixels: [
    [-0.5, 0, 0.3],
    [-0.5, 0.58, 0.3],
  ].map((p) => see(p).pixel),
};
const off = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test("photo script uses the same camera as Three.js", () => {
  const cam = new T.PerspectiveCamera(
    (360 / Math.PI) * Math.atan(640 / 980),
    961 / 1280,
    0.01,
    50,
  );
  cam.position.set(...truth.slice(0, 3));
  cam.rotation.set(truth[4], truth[3], truth[5], "YXZ");
  cam.updateMatrixWorld();
  for (const p of [
    [-0.6, 0.7, 0],
    [0.4, 1.9, 0.3],
    [0, 0, -0.5],
  ]) {
    const q = new T.Vector3(...p).project(cam),
      [u, v] = project(truth, p, image);
    assert.ok(Math.abs(((q.x + 1) * 961) / 2 - u) < 1e-6);
    assert.ok(Math.abs(((1 - q.y) * 1280) / 2 - v) < 1e-6);
  }
});
test("a known screen recovers the camera, lens and a size off its plane", () => {
  const r = measure({
    image,
    known: screen,
    check: [{ name: "corner", ...see([1.2, 0, 0.8]) }],
    measure: [shelf],
  });
  assert.ok(off(r.cam, truth) < 1e-3, String(r.cam));
  assert.ok(Math.abs(Math.exp(r.cam[6]) - 980) < 1);
  assert.ok(r.checks[0].off < 0.1);
  assert.ok(Math.abs(r.sizes[0].value - 0.58) < 1e-3);
  // The two ends of a height need not be picked exactly above each other.
  const slanted = {
    ...shelf,
    along: [0, 1, 0],
    pixels: [shelf.pixels[0], see([-0.2, 0.58, 0.3]).pixel],
  };
  const { sizes } = measure({ image, known: screen, measure: [slanted] });
  assert.ok(Math.abs(sizes[0].value - 0.58) < 1e-3);
});
test("an object is placed from where it touches the floor or its known top", () => {
  const floor = { point: [0, 0, 0], normal: [0, 1, 0] },
    top = { point: [0, 0.58, 0], normal: [0, 1, 0] },
    foot = [-0.5, 0, 0.3],
    corner = [0.4, 0.58, 0.3];
  const { places } = measure({
    image,
    known: screen,
    place: [
      { name: "foot", plane: floor, pixel: see(foot).pixel },
      { name: "corner", plane: top, pixel: see(corner).pixel },
    ],
  });
  assert.ok(off(places[0].value, foot) < 1e-3, String(places[0].value));
  assert.ok(off(places[1].value, corner) < 1e-3, String(places[1].value));
  for (const { value, range } of places)
    for (const k of [0, 2])
      assert.ok(range[k][0] < value[k] && range[k][1] > value[k]);
  // A plane above the camera cannot be seen by looking down at the floor.
  const sky = { point: [0, 9, 0], normal: [0, 1, 0] };
  assert.throws(
    () =>
      measure({
        image,
        known: screen,
        place: [{ name: "foot", plane: sky, pixel: see(foot).pixel }],
      }),
    /not in line/,
  );
});
test("the stated range covers the true size when points are picked badly", () => {
  // Fixed misplacements of up to 2 px, as from picking by eye.
  const slips = [
    [1.6, -0.9],
    [-1.2, 1.4],
    [0.7, 1.9],
    [-1.8, -0.6],
  ];
  const r = measure({
    image,
    known: screen.map((p, i) => ({
      ...p,
      pixel: p.pixel.map((v, k) => v + slips[i][k]),
    })),
    measure: [shelf],
  });
  const { low, high } = r.sizes[0];
  assert.ok(low < 0.58 && high > 0.58, `${low} to ${high}`);
  assert.ok(high - low > 0.005 && high - low < 0.2, `${low} to ${high}`);
});
test("a wrong known size shows up at the check point", () => {
  const known = screen.map((p) => ({
    ...p,
    world: [p.world[0] * 1.15, p.world[1], p.world[2]],
  }));
  const r = measure({
    image,
    known,
    check: [{ name: "corner", ...see([1.2, 0, 0.8]) }],
  });
  assert.ok(r.checks[0].off > 10, String(r.checks[0].off));
});
test("an edge can stand in for hidden corners", () => {
  // Two corners and four edges. The pixels are not at matching places.
  const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
    on = (a, b, t) => ({ edge: [a, b], pixel: see(between(a, b, t)).pixel }),
    [a, b, c, d] = screen.map((p) => p.world),
    floor = [
      [-1, 0, 0.6],
      [1, 0, 0.6],
    ];
  const known = [
    screen[0],
    screen[1],
    see([0.9, 0, 0.7]),
    on(b, c, 0.3),
    on(c, d, 0.7),
    on(d, a, 0.4),
    on(...floor, 0.2),
  ];
  const r = measure({ image, known });
  assert.ok(off(r.cam, truth) < 1e-3, String(r.cam));
  assert.throws(
    () => measure({ image, known: known.slice(1, 5) }),
    /Two edges count as one point/,
  );
});
test("known points that disagree give no sizes and name the bad one", () => {
  const known = [
    ...screen,
    see([0.9, 0, 0.7]),
    see([-0.8, 0, 0.9]),
    { ...see([1.2, 1.9, 0.2]), name: "door" },
  ];
  assert.ok(measure({ image, known }).error < 0.1);
  known[6] = { ...known[6], world: [0.9, 1.9, 0.2] };
  assert.throws(
    () => measure({ image, known }),
    /do not agree[\s\S]*Without door[\s\S]*measured on the real thing/,
  );
});
test("cloth settles on a box without passing into it", () => {
  const box = [
    [-0.2, 0, -0.2],
    [0.2, 0.3, 0.2],
  ];
  const side = 0.35;
  const { position, index, flat } = settle({
    outline: [
      [-side, -side],
      [side, -side],
      [side, side],
      [-side, side],
    ],
    lying: true,
    origin: [0, 0.34, 0],
    shapes: [{ box }],
    floor: 0,
    spacing: 0.04,
  });
  assert.equal(flat.length, position.length);
  let top = 0;
  for (let i = 0; i < position.length; i += 3) {
    const p = position.slice(i, i + 3);
    assert.ok(p[1] >= -1e-3, "below the floor");
    assert.ok(p.some((v, k) => v < box[0][k] + 1e-3 || v > box[1][k] - 1e-3));
    top = Math.max(top, p[1]);
  }
  assert.ok(top > 0.3 && top < 0.32, String(top));
  // Faces on top look up.
  const up = [];
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = index
      .slice(t, t + 3)
      .map((i) => new T.Vector3(...position.slice(3 * i, 3 * i + 3)));
    if (Math.min(a.y, b.y, c.y) < 0.3) continue;
    up.push(b.sub(a).cross(c.sub(a)).y > 0);
  }
  assert.ok(up.length > 20 && up.every(Boolean));
});
test("two sewn layers face outward and stay joined", () => {
  const { position, index, front } = settle({
    layers: 2,
    open: [0],
    outline: [
      [-0.2, 0],
      [0.2, 0],
      [0.2, 0.5],
      [-0.2, 0.5],
    ],
    pins: [[0, 0.49, 0.05]],
    origin: [0, 0.6, 0],
    spacing: 0.04,
  });
  assert.ok(front > 0 && front < index.length);
  // A closed shape that faces outward has a positive volume.
  const at = (i) => new T.Vector3(...position.slice(3 * i, 3 * i + 3));
  let volume = 0;
  for (let t = 0; t < index.length; t += 3)
    volume += at(index[t]).dot(at(index[t + 1]).cross(at(index[t + 2]))) / 6;
  assert.ok(volume > 0, String(volume));
  assert.throws(() => settle({ outline: [[0, 0]] }), /3 or more/);
});
test("too few points are refused", () => {
  assert.throws(() => solve({ known: screen.slice(0, 3), image }), /4 known/);
});
test("three points and an edge are enough once the lens is known", () => {
  const [a, b, c, d] = screen,
    edge = {
      edge: [c.world, d.world],
      pixel: see([0.1, 1.335, 0]).pixel,
    },
    known = [a, b, see([0.9, 0, 0.7]), edge],
    r = measure({ image, known, focal: 980 });
  assert.ok(off(r.cam, truth) < 1e-3, String(r.cam));
  assert.ok(r.few);
  assert.throws(() => solve({ image, known }), /4 known/);
  // Three points alone would fit perfectly even if one were wrong.
  assert.throws(
    () => solve({ image, known: known.slice(0, 3), focal: 980 }),
    /3 and an edge/,
  );
});
test("a flattened surface follows the camera", () => {
  const wall = {
      topLeft: [-2, 2.4, 0],
      topRight: [3, 2.4, 0],
      bottomLeft: [-2, 0, 0],
    },
    { size, matrix } = view(truth, wall, image),
    place = onto(matrix, 2);
  assert.deepEqual(size, [5, 2.4]);
  for (const [u, v] of [
    [0.2, 0.9],
    [0.5, 0.5],
    [0.7, 0.1],
  ]) {
    const world = [-2 + 5 * u, 2.4 - 2.4 * v, 0],
      [x, y] = project(truth, world, image),
      got = place(u, v);
    // The photo here is twice the size the camera was solved at.
    assert.ok(Math.hypot(got[0] - 2 * x, got[1] - 2 * y) < 1e-6);
  }
  // A floor that runs on behind the camera has no picture there.
  const floor = {
    topLeft: [-1, 0, 0],
    topRight: [1, 0, 0],
    bottomLeft: [-1, 0, 8],
  };
  const under = onto(view(truth, floor, image).matrix, 1);
  assert.ok(under(0.5, 0.1).every(Number.isFinite));
  assert.ok(under(0.5, 0.9).every(Number.isNaN));
  const { topLeft, topRight, bottomLeft } = wall;
  assert.throws(
    () =>
      view(
        truth,
        { topLeft: topRight, topRight: topLeft, bottomLeft: [3, 0, 0] },
        image,
      ),
    /mirrored/,
  );
  assert.throws(
    () => view(truth, { topLeft, topRight, bottomLeft: [-1, 0, 0] }, image),
    /right angle/,
  );
  // Lines are labeled with world positions, whichever way the edge runs.
  const { across, down } = ruler(wall, 1);
  assert.deepEqual(
    across.marks.map(([, value]) => value),
    [-2, -1, 0, 1, 2, 3],
  );
  assert.equal(across.name + down.name, "xy");
  assert.deepEqual(
    down.marks.map(([t, value]) => [+t.toFixed(3), value]),
    [
      [1, 0],
      [0.583, 1],
      [0.167, 2],
    ],
  );
  const slope = { ...wall, bottomLeft: [-2, 1.4, 1] };
  assert.equal(ruler(slope, 1).down.name, "m");
});
test("video frames are spread out, and blur counts as less sharp", async () => {
  const parts = moments(60, 3);
  assert.equal(parts.length, 3);
  parts.forEach((times, i) =>
    assert.ok(times.every((t) => t > 20 * i && t < 20 * (i + 1))),
  );
  const size = 12,
    paint = (shade) =>
      Uint8Array.from({ length: 4 * size * size }, (_, i) =>
        shade(Math.floor(i / 4) % size),
      ),
    hard = paint((x) => (x < 6 ? 0 : 240)),
    soft = paint((x) => Math.min(240, x * 20));
  assert.ok(sharpness(hard, size, size) > 2 * sharpness(soft, size, size) + 1);
  // Chrome asks for parts of the file to move around in it.
  const file = "package.json",
    whole = await readFile(file),
    server = serve(file, whole.length);
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  try {
    const url = `http://127.0.0.1:${server.address().port}/video`,
      ask = (range) => fetch(url, { headers: { range } }),
      part = await ask("bytes=3-9");
    assert.equal(part.status, 206);
    assert.equal(
      part.headers.get("content-range"),
      `bytes 3-9/${whole.length}`,
    );
    assert.equal(await part.text(), whole.subarray(3, 10).toString());
    assert.equal((await ask(`bytes=${whole.length}-`)).status, 416);
    assert.equal(await (await fetch(url)).text(), whole.toString());
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
test("screen share matches a panel facing the camera and drops hidden ones", () => {
  const camera = { position: [0, 1, 4], yaw: 0, pitch: 0, fov: 90 },
    view = [1000, 1000];
  // At 4 m a 90 degree view is 8 m across, so 2 x 2 m fills one sixteenth.
  const flat = share(camera, { min: [-1, 0, 0], max: [1, 2, 0] }, view);
  assert.ok(Math.abs(flat.share - 1 / 16) < 1e-9);
  assert.deepEqual(
    [flat.x, flat.y],
    [
      [375, 625],
      [375, 625],
    ],
  );
  const behind = share(camera, { min: [-1, 0, 6], max: [1, 2, 7] }, view);
  assert.equal(behind.share, 0);
  const half = share(camera, { min: [3, 0, 0], max: [5, 2, 0] }, view);
  assert.ok(Math.abs(half.share - 1 / 32) < 1e-9);
  // Standing inside a box fills the whole view.
  const inside = share(camera, { min: [-9, -9, -9], max: [9, 9, 9] }, view);
  assert.ok(Math.abs(inside.share - 1) < 1e-9);
});
test("a curved pattern is followed between the points picked on it", () => {
  // A 0.6 x 0.4 m cloth seen at an angle, bulging by 25 pixels in the middle.
  const size = [0.6, 0.4],
    see = (u, v) => {
      const w = -0.12 * u + 0.22 * v + 1,
        bulge = 25 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      return [
        (620 * u + 90 * v + 240) / w,
        (-70 * u + 520 * v + 200) / w + bulge,
      ];
    },
    pick = (n) =>
      Array.from({ length: n * n }, (_, i) => {
        const u = (i % n) / (n - 1),
          v = Math.floor(i / n) / (n - 1);
        return [u * size[0], v * size[1], ...see(u, v)];
      }),
    miss = ({ place }, u, v) => {
      const [a, b] = place(u, v),
        [c, d] = see(u, v);
      return Math.hypot(a - c, b - d);
    };
  const corners = fit(pick(2), size, solveRows),
    many = fit(pick(5), size, solveRows);
  assert.ok(miss(corners, 1, 1) < 1e-6);
  assert.ok(miss(corners, 0.5, 0.5) > 20);
  assert.ok(many.worst > 10, "reports that the cloth is not flat");
  for (const [u, v] of [
    [0.1, 0.1],
    [0.37, 0.6],
    [0.88, 0.4],
  ])
    assert.ok(miss(many, u, v) < 2, `${miss(many, u, v)} px at ${u}, ${v}`);
});
test("unwrapping cloth flat keeps it in one light map piece", () => {
  // A 1 m sheet with deep folds, and a plain box that must be left alone.
  const make = () => {
    const cloth = new T.PlaneGeometry(1, 1, 60, 10),
      p = cloth.getAttribute("position"),
      flat = Array.from(p.array);
    for (let i = 0; i < p.count; i++)
      p.setZ(i, 0.05 * Math.sin(p.getX(i) * 40));
    cloth.computeVertexNormals();
    const sheet = new T.Mesh(cloth),
      box = new T.Mesh(new T.BoxGeometry(1, 1, 1)),
      room = new T.Group().add(sheet, box);
    sheet.name = "sheet";
    return { room, sheet, flat, folded: p.clone() };
  };
  const pieces = (atlas) =>
      countPieces(atlas).find(({ name }) => name === "sheet").pieces,
    options = { resolution: 1024 };
  assert.ok(pieces(unwrapFlat(make().room, unwrapUVs, options)) > 10);
  const { room, sheet, flat, folded } = make();
  sheet.geometry.userData.flat = flat;
  const atlas = unwrapFlat(room, unwrapUVs, options);
  assert.equal(pieces(atlas), 1);
  const now = sheet.geometry.getAttribute("position");
  atlas.meshes
    .find(({ mesh }) => mesh === sheet)
    .sourceVertices.forEach((v, i) =>
      assert.ok(Math.abs(now.getZ(i) - folded.getZ(v)) < 1e-6),
    );
});
const scene = (args, input, env) => {
  const path = ".agents/skills/refine-3d-scene/scripts/scene.mjs";
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [path, ...args],
    {
      input,
      encoding: "utf8",
      timeout: 20_000,
      env: { ...process.env, ...env },
    },
  );
  return { status, stdout, stderr };
};
test("every scene command explains itself", () => {
  const { stdout, status } = scene(["help"]);
  assert.equal(status, 0);
  const names = [...stdout.matchAll(/^ {2}([a-z]+) {2,}[A-Z]/gm)];
  assert.equal(names.length, 11);
  for (const [, name] of names) {
    const asked = scene(["help", name]);
    assert.equal(asked.status, 0, name);
    assert.ok(asked.stdout.length > 300, name);
    assert.equal(scene([name, "--help"]).stdout, asked.stdout);
    if (name !== "pieces")
      assert.match(asked.stdout, new RegExp(`Example:\\n +node .* ${name} `));
  }
});
test("the scene command reads standard input and reports numbers", () => {
  const input = JSON.stringify({
    viewport: [1000, 1000],
    cameras: [
      { name: "a", position: [0, 0, 2], yaw: 0, pitch: 0, fov: 2 * 45 },
    ],
    objects: [{ name: "panel", min: [-1, -1, 0], max: [1, 1, 0] }],
  });
  const { status, stdout } = scene(["share", "-", "--json"], input);
  assert.equal(status, 0);
  assert.ok(Math.abs(JSON.parse(stdout)[0].share - 0.25) < 1e-6);
  assert.match(scene(["share", "-"], input).stdout, /a \| panel \| 25\.0%/);
});
test("the scene command tells wrong usage from failure", () => {
  for (const args of [
    ["nothing"],
    ["help", "nothing"],
    ["measure"],
    ["pieces"],
    ["share", "x.json", "--fast"],
    ["shoot", "look.json", "out", "--json"],
  ]) {
    const { status, stdout, stderr } = scene(args);
    assert.equal(status, 2, args.join(" "));
    assert.equal(stdout, "");
    assert.match(stderr, /Try: node scene\.mjs help/);
  }
  assert.equal(scene(["share", "missing.json"]).status, 1);
  for (const camera of ["door", "door=1,2", "door=1,2,3,,5"]) {
    const { status, stderr } = scene(["shoot", "-", "out", camera], "{}");
    assert.equal(status, 1);
    assert.match(stderr, /x,y,z,yaw,pitch|at least 5 numbers/);
  }
  assert.match(scene(["share", "-"], "{oops").stderr, /^scene: The input: /);
});
test("the scene command stops when no browser can be opened", () => {
  const { status, stderr } = scene(
    ["shoot", "-", "out", "door=0,1,2,0,0"],
    JSON.stringify({
      entry: "src/dimensions.js",
      html: "src/index.html",
      script: "app.js",
    }),
    { CHROME: "/nowhere" },
  );
  assert.equal(status, 1);
  assert.match(stderr, /Set CHROME/);
});
test("files used by both skills are the same in each", async () => {
  const at = (skill, file) =>
    readFile(`.agents/skills/${skill}/${file}`, "utf8");
  for (const file of [
    "references/diagnose.md",
    "references/evidence.md",
    "references/research.md",
    "scripts/blender.mjs",
    "scripts/cloth.mjs",
    "scripts/flatten-photo.mjs",
    "scripts/light-pieces.mjs",
    "scripts/look.mjs",
    "scripts/measure-photo.mjs",
    "scripts/scene.mjs",
    "scripts/screen-share.mjs",
    "scripts/straighten-photo.mjs",
    "scripts/video-frames.mjs",
  ])
    assert.equal(
      await at("build-3d-scene", file),
      await at("refine-3d-scene", file),
      file + " differs. Copy the newer one over the other.",
    );
});
test("links inside the skills lead somewhere", async () => {
  const slug = (title) =>
    title
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s/g, "-");
  for (const skill of ["build-3d-scene", "refine-3d-scene"]) {
    const top = `.agents/skills/${skill}/`,
      guides = (await readdir(top + "references")).map(
        (f) => "references/" + f,
      );
    for (const file of ["SKILL.md", ...guides]) {
      const text = await readFile(top + file, "utf8");
      for (const [, link] of text.matchAll(/\]\((?!https?:)([^)]+)\)/g)) {
        const [path, anchor] = link.split("#"),
          base = path ? file.replace(/[^/]*$/, "") + path : file,
          found = await readFile(top + base, "utf8"),
          titles = [...found.matchAll(/^#+ (.+)$/gm)].map(([, t]) => slug(t));
        assert.ok(!anchor || titles.includes(anchor), `${file}: ${link}`);
      }
    }
  }
});
