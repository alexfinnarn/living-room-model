import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { load } from "./scene.js";
const layout = new Uint8Array(await readFile("src/baked/layout.bin"));
const room = await load();
test("baked light matches the current furniture, colours and lamps", async () => {
  const baked = JSON.parse(await readFile("src/baked/scene.json", "utf8")),
    now = room.signature(room.scene);
  const advice = "The scene changed after the bake. Run npm run bake.";
  assert.equal(now.length, baked.length, advice);
  now.forEach((row, i) =>
    row.forEach((v, k) =>
      assert.ok(Math.abs(v - baked[i][k]) < 0.002, `${advice} Mesh ${i}`),
    ),
  );
});
test("a moved object is reported as stale", () => {
  const before = room.signature(room.scene),
    mesh = room.lit[40];
  mesh.position.x += 0.02;
  room.scene.updateMatrixWorld(true);
  const after = room.signature(room.scene);
  mesh.position.x -= 0.02;
  room.scene.updateMatrixWorld(true);
  const moved = after.filter((row, i) =>
    row.some((v, k) => Math.abs(v - before[i][k]) >= 0.002),
  );
  assert.equal(moved.length, 1);
});
test("light map layout is refused for a different scene and leaves it alone", async () => {
  const first = room.lit[0].geometry;
  assert.equal(await room.applyLayout(room.lit.slice(1), layout), false);
  assert.equal(await room.applyLayout([...room.lit].reverse(), layout), false);
  assert.equal(room.lit[0].geometry, first);
});
test("light map layout keeps every triangle in place and inside the image", async () => {
  const corners = ({ geometry }) => {
    const { index, attributes } = geometry,
      out = [];
    for (let i = 0; i < (index ?? attributes.position).count; i++) {
      const v = index ? index.getX(i) : i;
      out.push(attributes.position.getX(v), attributes.position.getY(v));
    }
    return out;
  };
  const before = room.lit.map(corners);
  assert.equal(await room.applyLayout(room.lit, layout), true);
  room.lit.forEach((mesh, i) => {
    assert.deepEqual(corners(mesh), before[i]);
    const { array } = mesh.geometry.getAttribute("uv1");
    assert.ok(array.every((v) => v >= 0 && v <= 1));
  });
});
test("nothing that only lights the bake is drawn", () => {
  assert.ok(room.bakeOnly.length > 0);
  assert.ok(room.bakeOnly.every((o) => o.visible === false));
});
test("every view starts in free space and can be reached on foot", () => {
  const step = 0.04,
    grid = (v) => Math.round(v / step),
    cells = room.views.map(([x, z]) => [grid(x), grid(z)]),
    seen = new Set([String(cells[0])]),
    queue = [cells[0]];
  for (const [x, z] of room.views) assert.ok(room.free(x, z), `${x}, ${z}`);
  for (const [i, j] of queue)
    for (const next of [
      [i + 1, j],
      [i - 1, j],
      [i, j + 1],
      [i, j - 1],
    ]) {
      if (seen.has(String(next))) continue;
      if (!room.free(next[0] * step, next[1] * step)) continue;
      seen.add(String(next));
      queue.push(next);
    }
  for (const cell of cells) assert.ok(seen.has(String(cell)), String(cell));
});
