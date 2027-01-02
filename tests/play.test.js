// Whether the person and the cat you can play go where they should. The cat has
// the abilities of the model cat in cat.test.js. See src/play/body.js.
import test from "node:test";
import assert from "node:assert/strict";
import { length, width } from "../src/dimensions.js";
import { bodies, createBody, createSolids } from "../src/play/body.js";
import { readFile } from "node:fs/promises";
import { findSeat } from "../src/play/seat.js";
import { seatAt } from "../src/seats.js";
import { load } from "./scene.js";

const { scene, cats, T, lit, applyLayout } = await load(),
  { behind } = cats,
  [low, high] = behind.perches;
// On the page, attaching the baked light turns every box into triangles.
assert.ok(await applyLayout(lit, await readFile("src/baked/layout.bin")));
function enter(who, idea, [x, z, y]) {
  cats.show(scene, idea);
  scene.updateMatrixWorld(true);
  const it = createBody(
    bodies[who],
    createSolids(T, scene, who === "cat" ? ["cat"] : []),
    {
      limit: (x, z) => Math.abs(x) < width / 2 && Math.abs(z) < length / 2,
    },
  );
  assert.ok(it.put(x, z, y), `${who} does not fit`);
  return it;
}
// Heads straight for a spot, jumping when told to, and says how close it came.
function walk(it, [x, z], jump = false, seconds = 8) {
  let left;
  for (let t = 0; t < seconds; t += 1 / 60) {
    const [dx, dz] = [x - it.me.x, z - it.me.z];
    left = Math.hypot(dx, dz);
    if (left < 0.03) break;
    const v = Math.min(it.body.walk, left * 30) / left;
    it.move(1 / 60, { x: dx * v, z: dz * v, jump });
  }
  return left;
}

test("the cat you play walks up the ramp and along to both perches", () => {
  const cat = enter("cat", "behind", [-1.257, -1.25, 0]);
  const { from } = behind.ramp,
    middle = (behind.deck.z[0] + behind.deck.z[1]) / 2;
  walk(cat, [from[0] - 0.02, -1.6]);
  // Along the wall. Farther out, she climbs into the end table's open shelf.
  const wall = -length / 2;
  walk(cat, [from[0] - 0.02, wall], false, 2);
  walk(cat, [0.02, wall], false, 4);
  assert.ok(cat.me.y > 0.95, `stopped on the ramp at ${cat.me.x}, ${cat.me.y}`);
  walk(cat, [cat.me.x, middle], false, 2);
  assert.ok(Math.abs(cat.me.y - behind.deck.top) < 0.05, `${cat.me.y}`);
  // Out from under the low perch, between its post and its leg.
  walk(cat, [-0.19, middle - 0.04], false, 2);
  walk(cat, [0.06, middle - 0.04], false, 2);
  const deck = { ...cat.me };
  walk(cat, [low.x, middle], true, 2);
  for (let i = 0; i < 60; i++) cat.move(1 / 60, {});
  assert.ok(Math.abs(cat.me.y - low.top) < 0.1, `low perch: ${cat.me.y}`);
  // Back on the deck, and right along the bridge instead.
  Object.assign(cat.me, deck);
  const along = behind.deck.z[0] + behind.bridge.width / 2;
  walk(cat, [0.1, along]);
  walk(cat, [0.6, along], true, 2);
  walk(cat, [high.x, along]);
  assert.ok(Math.abs(cat.me.y - high.top) < 0.1, `high perch: ${cat.me.y}`);
});
test("a person walks across the room, but not through the couch", () => {
  const person = enter("human", "none", [-0.8, 1, 0]);
  assert.ok(Math.hypot(person.me.x + 0.8, person.me.z - 1) < 0.5);
  assert.ok(person.me.y < 0.05, `stands on something at ${person.me.y}`);
  assert.ok(walk(person, [0.9, 1.05]) < 0.1, `stuck at ${person.me.x}`);
  walk(person, [0.9, -1.8], true);
  assert.ok(person.me.z > -1.3, "walked through the couch");
});
test("nobody leaves the room", () => {
  for (const who of ["human", "cat"])
    for (const to of [
      [9, 0],
      [-9, 0],
      [0, 9],
      [0, -9],
    ]) {
      const { me } = (() => {
        const it = enter(who, "none", [0.3, 1, 0]);
        walk(it, to, true, 5);
        return it;
      })();
      assert.ok(Math.abs(me.x) < width / 2 && Math.abs(me.z) < length / 2);
      assert.ok(me.y > -0.01 && me.y < 2.1, `${me.y}`);
    }
});
test("someone 5 ft 9 in can lounge on the couch with their feet on the ottoman", () => {
  const person = enter("human", "none", [-0.1, 0.2, 0]),
    found = findSeat(person, Math.PI, { seatAt });
  assert.ok(found?.up, JSON.stringify(found));
  // On the couch, facing the room, with a cushion behind.
  assert.ok(found.z < -1 && Math.cos(found.heading) > 0.9);
  assert.ok(found.back !== null);
  assert.ok(Math.abs(found.feet - 0.5) < 0.03, `feet at ${found.feet}`);
  // Nobody sits in the middle of the floor.
  const away = enter("human", "none", [0.6, 1.1, 0]);
  assert.equal(findSeat(away, 0, { seatAt, reach: 0.4 }), null);
});
