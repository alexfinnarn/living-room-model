import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three/webgpu";
import {
  coop,
  door,
  framing,
  height,
  length,
  panelsPerSide,
  proud,
  roof,
  sidingDepth,
  width,
  windows,
} from "../src/container/dimensions.js";
import {
  choices,
  parse,
  sidingAreas,
  today,
} from "../src/container/options.js";
import {
  paintFor,
  reflectance,
  steelArea,
  summary,
  vinylFor,
} from "../src/container/estimate.js";
import { createWorld, free, views } from "../src/container/scene.js";
import { rafterTop } from "../src/container/today.js";

const blank = () => new T.Texture(),
  names = ["doorSide", "windowSide", "blankEnd", "cargo", "plywood", "grass"],
  world = createWorld(Object.fromEntries(names.map((n) => [n, blank()]))),
  L = length / 2,
  W = width / 2;
const show = (change) => {
  const container = world.show({ ...today, ...change });
  world.root.updateMatrixWorld(true);
  return container;
};
const { finish, color } = choices;
const combinations = Object.keys(finish.values).flatMap((finish) =>
  Object.keys(color.values).flatMap((color) =>
    ["lap", "vertical"].flatMap((boards) =>
      ["off", "on"].map((coop) => ({ finish, color, boards, coop })),
    ),
  ),
);
// Names of what a straight line meets, nearest first.
function meets(container, from, toward, far = 1) {
  const ray = new T.Raycaster(
    new T.Vector3(...from),
    new T.Vector3(...toward).normalize(),
    0,
    far,
  );
  return ray.intersectObject(container).map(({ object }) => object.name);
}
const fromWindowSide = (c, x, y) => meets(c, [x, y, -W - 0.5], [0, 0, 1], 0.7),
  fromDoorSide = (c, x, y, far = 0.7) =>
    meets(c, [x, y, W + 0.9], [0, 0, -1], far + 0.4);

test("the steel has the standard size of a 40 ft high cube", () => {
  const walls = new T.Box3();
  show().traverse((o) => {
    if (["corner post", "top rail"].includes(o.name)) walls.expandByObject(o);
  });
  const size = walls.getSize(new T.Vector3());
  for (const [got, want] of [
    [size.x, 12.192],
    [size.y, 2.896],
    [size.z, 2.438],
  ])
    assert.ok(Math.abs(got - want) < 0.005, `${got} is not ${want}`);
});
test("the roof rises two feet and its panels are 3 x 5 ft", () => {
  const container = show(),
    metal = container.getObjectByName("roof metal"),
    box = new T.Box3().setFromObject(metal);
  assert.ok(Math.abs(rafterTop(0) - height - 0.6096) < 1e-9);
  assert.ok(Math.abs(box.max.x - box.min.x - panelsPerSide * 0.9144) < 0.001);
  const p = metal.geometry.getAttribute("position"),
    a = new T.Vector3(),
    b = new T.Vector3();
  // The first triangle runs from the ridge to the eave.
  a.fromBufferAttribute(p, 1);
  b.fromBufferAttribute(p, 2);
  assert.ok(Math.abs(a.distanceTo(b) - 1.524) < 0.001);
  // It reaches past the walls on every side, so rain drips clear of siding.
  assert.ok(box.max.x > L + framing + sidingDepth);
  assert.ok(
    roof.gap / 2 + 1.524 * Math.cos(roof.slope) > W + framing + sidingDepth,
  );
});
test("the door and windows are real openings in the steel", () => {
  const steel = (list) => list.filter((n) => n.endsWith("wall"));
  const container = show();
  for (const { x, bottom, height } of windows) {
    assert.deepEqual(
      steel(fromWindowSide(container, x, bottom + height / 2)),
      [],
    );
    assert.equal(steel(fromWindowSide(container, x, bottom - 0.3)).length, 1);
  }
  const middle = door.bottom + door.height / 2;
  assert.deepEqual(steel(fromDoorSide(container, door.x, middle)), []);
  assert.equal(steel(fromDoorSide(container, door.x + 1, middle)).length, 1);
});
test("siding ends level with the door and windows and covers neither", () => {
  assert.ok(Math.abs(framing + sidingDepth - proud) < 0.01);
  for (const boards of ["lap", "vertical"]) {
    const container = show({ finish: "vinyl", boards });
    for (const { x, bottom, height } of windows) {
      const list = fromWindowSide(container, x + 0.2, bottom + height / 2);
      assert.ok(!list.some((n) => n.endsWith("siding")), list.join());
    }
    const list = fromDoorSide(container, door.x, 1.4);
    assert.ok(!list.some((n) => n.endsWith("siding")), list.join());
    // Elsewhere the siding hides the steel, the brackets and the boards.
    for (let x = -5.9; x < 5.9; x += 0.37) {
      if (Math.abs(x - door.x) > 0.7)
        for (const y of [0.13, 0.95, 1.77, 2.6])
          assert.equal(
            fromDoorSide(container, x, y)[0],
            "door siding",
            `${x}, ${y}`,
          );
      if (windows.every((w) => Math.abs(x - w.x) > 0.6))
        for (const y of [0.16, 0.98, 1.79, 2.62])
          assert.equal(
            fromWindowSide(container, x, y)[0],
            "window siding",
            `${x}, ${y}`,
          );
    }
  }
});
test("the hatch and nest boxes open through the steel and any siding", () => {
  const { hatch, nests } = coop;
  for (const finish of ["none", "paint", "vinyl"])
    for (const boards of ["lap", "vertical"]) {
      const container = show({ finish, boards, coop: "on" });
      const way = fromWindowSide(container, hatch.x, hatch.bottom + 0.2).filter(
        (n) => n !== "wire",
      );
      assert.deepEqual(way, [], `${finish} ${boards} hatch: ${way}`);
      // From inside, the first thing met through the opening is the nest.
      const nest = meets(
        container,
        [nests.x + 0.15, nests.bottom + 0.2, W - 0.3],
        [0, 0, 1],
        1,
      );
      assert.equal(nest[0], "nest box", `${finish} ${boards}: ${nest}`);
    }
});
test("options leave today's container as it was", () => {
  const shape = (container) => {
    const out = [];
    container.traverse(({ isMesh, name, geometry, matrixWorld }) => {
      if (isMesh)
        out.push(
          [
            name,
            ...geometry.getAttribute("position").array,
            ...matrixWorld.elements,
          ]
            .map((v) => (typeof v === "number" ? v.toFixed(5) : v))
            .join(),
        );
    });
    return out;
  };
  const before = shape(show());
  const sided = shape(show({ finish: "vinyl" }));
  for (const part of before) assert.ok(sided.includes(part));
  show({ finish: "paint", coop: "on" });
  assert.deepEqual(shape(show()), before);
});
test("every combination builds, and every view stands in the open", () => {
  for (const state of combinations) {
    show(state).traverse(({ isMesh, geometry, name }) => {
      if (!isMesh) return;
      const { array } = geometry.getAttribute("position");
      assert.ok(array.length && array.every(Number.isFinite), name);
    });
    views.forEach(([x, z], i) =>
      assert.ok(
        free(x, z, state),
        `view ${i + 1} with ${JSON.stringify(state)}`,
      ),
    );
  }
});
test("the glass door is the only way in", () => {
  for (const state of combinations) {
    for (let z = W + 2; z > 0; z -= 0.02)
      assert.ok(free(door.x, z, state), `blocked at ${z}`);
    // Try to cross each wall in many places, in steps shorter than a stride.
    for (let x = -L; x < L; x += 0.1)
      for (const side of [-1, 1]) {
        if (side > 0 && Math.abs(x - door.x) < 0.5) continue;
        const open = [-0.2, -0.1, 0, 0.1, 0.2].every((d) =>
          free(x, side * (W + d), state),
        );
        assert.ok(!open, `walked through the wall at ${x}`);
      }
  }
});
test("the run blocks the way only when there is a coop", () => {
  const x = (coop.run.x[0] + coop.run.x[1]) / 2,
    z = -W - coop.run.depth / 2;
  assert.ok(free(x, z, today));
  assert.ok(!free(x, z, { ...today, coop: "on" }));
});
test("an address sets the options and ignores what it does not know", () => {
  assert.deepEqual(parse(""), today);
  assert.deepEqual(parse("finish=vinyl&color=sage&coop=on"), {
    ...today,
    ...{ finish: "vinyl", color: "sage", coop: "on" },
  });
  assert.deepEqual(parse("finish=constructor&coop=maybe&x=1"), today);
});

// Surface of a mesh in square metres, or its shadow along one axis.
function surface(mesh, along) {
  const at = mesh.geometry.getAttribute("position"),
    corners = [0, 1, 2].map(() => new T.Vector3());
  let sum = 0;
  for (let i = 0; i < at.count; i += 3) {
    const [a, b, c] = corners.map((v, k) => v.fromBufferAttribute(at, i + k)),
      normal = b.sub(a).cross(c.sub(a));
    sum += (along ? Math.abs(normal[along]) : normal.length()) / 2;
  }
  return sum;
}
const near = (got, want, part) =>
  assert.ok(Math.abs(got / want - 1) < part, `${got} is not near ${want}`);
test("paint changes the outside steel and nothing else", () => {
  const looks = (container) => {
    const out = {};
    container.traverse((o) => {
      if (o.isMesh && o.name) (out[o.name] ??= []).push(o.material);
    });
    return out;
  };
  const before = looks(show()),
    painted = looks(show({ finish: "paint", color: "green" }));
  for (const name of ["door wall", "window wall", "blank wall", "cargo doors"])
    assert.equal(painted[name][0].color.getHex(), 0x0b7245, name);
  for (const name of ["door wall, inside", "roof metal", "lock rod", "floor"])
    assert.deepEqual(painted[name], before[name], name);
  assert.deepEqual(looks(show()), before);
});
test("the paint estimate matches the steel in the model", () => {
  for (const coop of ["off", "on"]) {
    const state = { ...today, finish: "paint", coop },
      container = show(state),
      { walls } = steelArea(state);
    for (const [face, { ridged }] of Object.entries(walls))
      near(surface(container.getObjectByName(face + " wall")), ridged, 0.01);
  }
  const { area, gallons } = paintFor({ ...today, finish: "paint" });
  // Flat, the four sides of the steel come to about 900 square feet.
  assert.ok(area > 900 && area < 1000, `${area}`);
  assert.deepEqual(gallons, [
    Math.ceil((area * 2.2) / 315),
    Math.ceil((area * 2.2) / 190),
  ]);
});
test("the vinyl estimate covers the siding in the model", () => {
  const container = show({ finish: "vinyl" }),
    areas = Object.fromEntries(sidingAreas().map((s) => [s.face, s.area])),
    shown = (face, axis) =>
      surface(container.getObjectByName(face + " siding"), axis);
  const open = (list) => list.reduce((sum, o) => sum + o.width * o.height, 0);
  // The estimate leaves the door and windows in, as the trade does.
  near(shown("door", "z") + open([door]), areas.door, 0.01);
  near(shown("window", "z") + open(windows), areas.window, 0.01);
  near(shown("blank", "x"), areas.blank, 0.02);
  const lap = vinylFor({ ...today, finish: "vinyl" }),
    upright = vinylFor({ ...today, finish: "vinyl", boards: "vertical" }),
    hens = vinylFor({ ...today, finish: "vinyl", coop: "on" });
  assert.equal(lap.squares, Math.ceil((lap.area * 1.1) / 100));
  assert.equal(upright.starter, 0);
  assert.ok(upright.channel > lap.channel && hens.channel > lap.channel);
});
test("light reflectance runs from black to white", () => {
  assert.ok(
    reflectance(0) === 0 && Math.abs(reflectance(0xffffff) - 100) < 0.01,
  );
  // The middle gray of a photo card reflects 18%.
  assert.ok(Math.abs(reflectance(0x777777) - 18.4) < 0.2);
  assert.equal(Math.round(reflectance(0x0b7245)), 13);
  assert.deepEqual(summary(today), []);
});
