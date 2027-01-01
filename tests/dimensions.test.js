import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./scene.js";
import {
  hallwayLength,
  musicRoom,
  sx,
  sz,
  height,
  tvWidth,
  tvHeight,
  inch,
  ottoman,
  coffeeTable,
  mediaStand,
  scratchingPost,
} from "../src/dimensions.js";

const { free } = await load();

test("interior dimensions and active TV rectangle match supplied sizes", () => {
  for (const [a, b] of [
    [5.1 * sx, 164 * inch],
    [4.4 * sz, 156 * inch],
    [height, 87 * inch],
    [Math.hypot(tvWidth, tvHeight), 55 * inch],
    [tvWidth / tvHeight, 16 / 9],
  ])
    assert.ok(Math.abs(a - b) < 1e-8);
});

test("approximate hallway length converts to metres", () => {
  assert.ok(Math.abs(hallwayLength - 1.9558) < 1e-8);
});

test("music room measurements convert to metres", () => {
  assert.ok(Math.abs(musicRoom.width - 2.921) < 1e-8);
  assert.ok(Math.abs(musicRoom.length - 3.8354) < 1e-8);
  assert.ok(Math.abs(musicRoom.height - 2.3622) < 1e-8);
});

test("ottoman and coffee table stand clear of the sectional and each other", () => {
  const box = ({ x, z, width, depth }) => ({
    left: x - width / (2 * sx),
    right: x + width / (2 * sx),
    back: z - depth / (2 * sz),
    front: z + depth / (2 * sz),
  });
  const seat = box(ottoman),
    table = box(coffeeTable);
  for (const { x, z } of [ottoman, coffeeTable])
    assert.equal(free(x, z), false);
  // Gaps to the long sofa, the short sofa and between the two pieces, in metres.
  for (const gap of [
    (seat.back + 1.19) * sz,
    (table.back + 1.19) * sz,
    (1.55 - table.right) * sx,
    (table.left - seat.right) * sx,
  ])
    assert.ok(gap > 0.03 && gap < 0.3, String(gap));
});

test("media stand carries the TV and clears the wall, mat and register", () => {
  const { x, z, width, depth, height } = mediaStand,
    front = z - depth / (2 * sz),
    back = z + depth / (2 * sz);
  assert.equal(free(x, z), false);
  assert.equal(free(x, front - 0.15), true);
  assert.ok(width > tvWidth + 0.1);
  // The bottom of the bezel, from the panel centre in the media wall builder.
  const gap = 1.012 - (tvHeight + 0.024) / 2 - height;
  assert.ok(gap > 0.03 && gap < 0.1, String(gap));
  assert.ok(2.2 - back > 0.028);
  // The legs stand 20 mm inside the top, behind the mat's far edge.
  assert.ok(front * sz + 0.02 >= (1.403 + 0.337) * sz);
  assert.ok(x + width / (2 * sx) < 1.172 - 0.59 / 2);
});

test("scratching post footprint blocks walking without closing the hall path", () => {
  assert.equal(free(scratchingPost.x, scratchingPost.z), false);
  assert.equal(free(0.64, 1.19), true);
});
