import test from "node:test";
import assert from "node:assert/strict";
import { distance, penumbra } from "../src/lighting.js";
test("sectional interior, front face and open floor have correct distance signs", () => {
  assert.ok(distance(0.68, 0.44, -1.68) < 0);
  assert.ok(Math.abs(distance(0.68, 0.44, -1.19)) < 1e-6);
  assert.ok(distance(0, 0.01, 0.7) > 0.5);
});
test("shadow strength is bounded across the floor", () => {
  const lamp = { position: { x: -1.925, y: 2.005, z: -1.655 } };
  for (let x = -2.5; x < 2.5; x += 0.2)
    for (let z = -2.1; z < 2.1; z += 0.2) {
      const s = penumbra(x, 0.012, z, lamp);
      assert.ok(s >= 0 && s <= 1);
    }
});
test("new entry furniture casts shadows without closing the central path", () => {
  assert.ok(distance(1.85, 0.45, 1.537) < 0);
  assert.ok(distance(-0.767, 0.2, 1.59) < 0);
  assert.ok(distance(0.64, 1.15, 1.19) > 0.4);
});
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
} from "../src/dimensions.js";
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
  for (const { x, z, height } of [ottoman, coffeeTable])
    assert.ok(distance(x, height / 2, z) < 0);
  // Gaps to the long sofa, the short sofa and between the two pieces, in metres.
  for (const gap of [
    (seat.back + 1.19) * sz,
    (table.back + 1.19) * sz,
    (1.55 - table.right) * sx,
    (table.left - seat.right) * sx,
  ])
    assert.ok(gap > 0.03 && gap < 0.3, String(gap));
});
