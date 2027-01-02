// Whether the drawn objects and the places a viewer can walk follow the records
// in src/dimensions.js.
import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./scene.js";
import {
  inch,
  length,
  mediaStand,
  scratchingPost,
  sx,
  sz,
  tv,
} from "../src/dimensions.js";

const room = await load();
const near = (a, b, what, within = 1e-3) =>
  assert.ok(Math.abs(a - b) < within, `${what}: ${a}, expected ${b}`);
// Each drawn mesh as a box in metres, in the order the scene was built.
function boxes({ scene, T }) {
  const out = [];
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (o.isMesh) out.push(new T.Box3().setFromObject(o, true));
  });
  return out;
}
// Walks from one open spot toward a blocked one, in plan coordinates, and says
// how far along the line, from 0 to 1, the viewer gets.
function edge({ free }, from, to) {
  const at = (t) => free(...from.map((v, i) => v + (to[i] - v) * t));
  assert.ok(at(0) && !at(1), "the line should start free and end blocked");
  let [open, shut] = [0, 1];
  for (let i = 0; i < 40; i++) {
    const t = (open + shut) / 2;
    if (at(t)) open = t;
    else shut = t;
  }
  return open;
}

test("moving the scratching post 10 cm moves the model and its footprint alike", async () => {
  const before = boxes(room),
    { x, z } = scratchingPost;
  for (const [axis, scale, from, to] of [
    ["x", sx, [1.2, z], [x, z]],
    // Beside the post's centre, where the cat and side table leave room.
    ["z", sz, [1.5, 1], [1.5, z]],
  ]) {
    const step = -0.1,
      other = axis === "x" ? "z" : "x",
      place = scratchingPost[axis] + step / scale,
      moved = await load({ scratchingPost: { [axis]: place } }),
      after = boxes(moved);
    assert.equal(after.length, before.length);

    // Only the post moves, and every part of it by the same amount.
    const parts = after.filter((box, i) => !box.equals(before[i])),
      whole = new room.T.Box3();
    assert.ok(parts.length > 4, `${parts.length} parts moved`);
    after.forEach((box, i) => {
      if (box.equals(before[i])) return;
      whole.union(before[i]);
      for (const side of ["min", "max"]) {
        near(box[side][axis] - before[i][side][axis], step, "mesh", 1e-6);
        near(box[side][other], before[i][side][other], "sideways", 1e-6);
      }
    });
    near((whole.min[axis] + whole.max[axis]) / 2, scratchingPost[axis] * scale);
    near(whole.max[axis] - whole.min[axis], scratchingPost.base, "width");

    // One footprint moves with it, and so does the place where a viewer stops.
    const changed = moved.obstacles.filter((row, i) =>
      row.some((v, k) => v !== room.obstacles[i][k]),
    );
    assert.equal(changed.length, 1);
    near(changed[0][axis === "x" ? 0 : 1] * scale, place * scale, "footprint");
    const reach = (r) =>
      edge(r, from, to) *
      (to[axis === "x" ? 0 : 1] - from[axis === "x" ? 0 : 1]);
    near((reach(moved) - reach(room)) * scale, step, "where a viewer stops");
  }
});

test("the TV is drawn where its record says, just above the stand", () => {
  const { scene, T, free } = room,
    box = (name) => {
      const mesh = scene.getObjectByName(name);
      assert.ok(mesh, name);
      return new T.Box3().setFromObject(mesh, true);
    },
    screen = box("TV screen"),
    bezel = box("TV bezel"),
    size = (b) => b.getSize(new T.Vector3()),
    middle = (b) => b.getCenter(new T.Vector3());

  // The visible panel, after the room's sideways stretch.
  near(size(screen).x, tv.width, "panel width");
  near(size(screen).y, tv.height, "panel height");
  near(Math.hypot(size(screen).x, size(screen).y), 55 * inch, "diagonal");
  near(middle(screen).x, tv.x * sx, "panel centre");
  near(middle(screen).y, tv.y + tv.raise, "panel centre height");

  near(middle(bezel).x, tv.x * sx, "bezel centre");
  near(middle(bezel).y, tv.y, "bezel centre height");
  near(middle(bezel).z, tv.z * sz, "bezel distance");
  // A border on every side, with the panel in front of it and not buried.
  for (const gap of [
    screen.min.x - bezel.min.x,
    bezel.max.x - screen.max.x,
    screen.min.y - bezel.min.y,
    bezel.max.y - screen.max.y,
  ])
    assert.ok(gap > 0.005 && gap < 0.02, `border of ${gap}`);
  const proud = bezel.min.z - screen.max.z;
  assert.ok(proud > 0 && proud < 0.005, `panel ${proud} in front`);

  // Centred over the stand, clear of its top and the wall.
  near(tv.x, mediaStand.x, "TV over the stand");
  const gap = bezel.min.y - mediaStand.height;
  assert.ok(gap > 0.03 && gap < 0.1, `${gap} above the stand`);
  assert.ok(bezel.max.z < length / 2);
  // The stand blocks walking by itself. The TV adds no footprint.
  const over = room.obstacles.filter(
    ([x, z, w, d]) => Math.abs(tv.x - x) < w && Math.abs(tv.z - z) < d,
  );
  assert.equal(over.length, 1);
  near(over[0][2] * 2 * sx, mediaStand.width, "stand footprint");
  assert.equal(free(tv.x, tv.z), false);
});
