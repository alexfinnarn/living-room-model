// Whether the cat furniture works for a cat, by sending one up it. See walker.js.
import test from "node:test";
import assert from "node:assert/strict";
import { couch, endTable, inch, width } from "../src/dimensions.js";
import { bodies } from "../src/play/body.js";
import { load } from "./scene.js";
import { explore } from "./walker.js";

// docs/cat-furniture.md says where these come from.
const cat = {
  // The smallest opening of a common cat flap for small to average cats.
  width: 0.12,
  // guess: shoulder height is about 25 cm, with the head carried a little higher.
  height: 0.3,
  // The widest gap between shelves that buying guides suggest, 24 in.
  rise: 0.61,
  // guess
  ...{ step: 0.1, lean: 0.03, jump: 0.9 },
};
const { scene, cats, T } = await load(),
  { behind } = cats,
  // The floor between the end table and the speaker, out in the room.
  floor = [-1.257, -1.25],
  // Metres, along the window wall.
  area = { x: [-1.5, 2.05], z: [-1.98, -1], y: 1.9 },
  send = (idea, body = cat) => {
    cats.show(scene, idea);
    scene.updateMatrixWorld(true);
    return explore(T, scene, body, { ...area, through: behind.gap });
  },
  on = (places, name) => places.filter((p) => p.on === name),
  named = (name) => {
    const out = [];
    scene.getObjectByName("cat furniture").traverse((o) => {
      if (o.name === name) out.push(new T.Box3().setFromObject(o));
    });
    return out;
  };

test("the cat you play is the cat the tests send", () => {
  for (const key of ["width", "height", "step", "lean", "rise"])
    assert.equal(bodies.cat[key], cat[key], key);
});
test("the couch and end table are where they were measured", () => {
  cats.show(scene, "none");
  scene.updateMatrixWorld(true);
  const corner = width / 2,
    low = [];
  scene.traverseVisible((o) => {
    if (!o.isMesh) return;
    const box = new T.Box3().setFromObject(o);
    // Along the window wall, standing low, and too big to be trim.
    if (
      box.min.z < -1.7 &&
      box.max.z > -1.4 &&
      box.min.y < 0.72 &&
      box.max.y > 0.7 &&
      box.max.y < 1
    )
      low.push(box);
  });
  for (const end of [couch.end, endTable.end])
    assert.ok(
      low.some((b) => Math.abs(corner - b.min.x - end) < 0.006),
      `nothing ends ${end / inch} in from the corner`,
    );
});
test("a cat can walk up behind the couch and reach both perches", () => {
  const go = send("behind"),
    walked = go(...floor, { jumps: false });
  assert.ok(on(walked, "ramp").length, "she cannot get on the ramp");
  assert.ok(on(walked, "deck").length, "the ramp does not reach the deck");
  const places = go(...floor);
  for (const { x, top } of behind.perches) {
    const perch = on(places, "perch").filter((p) => Math.abs(p.y - top) < 0.02);
    assert.ok(perch.length, `she cannot reach the perch at ${x}`);
    // Room to curl up, and not just a corner to stand on.
    const size = (k) =>
      Math.max(...perch.map((p) => p[k])) - Math.min(...perch.map((p) => p[k]));
    assert.ok(size("x") > 0.35 && size("z") > 0.2);
  }
});
test("the bridge connects the two perches", () => {
  const high = behind.perches[1].top - 0.02,
    middle = [0.9, behind.deck.z[0] + behind.bridge.width / 2];
  // She strolls from the bridge on to the high perch.
  assert.ok(
    on(send("behind")(...middle, { jumps: false, on: "bridge" }), "perch").some(
      (p) => p.y > high,
    ),
  );
  // Only the furniture counts here. In the room she also climbs the blinds.
  const group = scene.getObjectByName("cat furniture"),
    bridge = group.getObjectByName("bridge"),
    reached = () =>
      on(
        explore(T, group, cat, { ...area, through: behind.gap })(
          behind.ramp.from[0] + 0.1,
          behind.gap,
        ),
        "perch",
      );
  assert.ok(reached().some((p) => p.y > high));
  bridge.visible = false;
  assert.ok(reached().length, "the low perch needs no bridge");
  assert.ok(!reached().some((p) => p.y > high));
});
test("the gap is only just wide enough", () => {
  // 5 in is 12.7 cm. A cat 1 cm wider than the gap cannot use the ramp.
  const go = send("behind", { ...cat, width: couch.gap + 0.01 });
  assert.deepEqual(on(go(...floor, { jumps: false }), "deck"), []);
  // A 2x4 fits. A 2x6 needs the couch pulled out.
  assert.ok(behind.ramp.width < couch.gap && 5.5 * inch > couch.gap);
});
test("it stands up without the wall", () => {
  cats.show(scene, "behind");
  scene.updateMatrixWorld(true);
  // Nothing goes into the wall, and everything stays clear of the couch's side
  // of the gap while it is lower than the couch back.
  const wall = -3.9624 / 2;
  scene.getObjectByName("cat furniture").traverse((o) => {
    if (!o.isMesh) return;
    const box = new T.Box3().setFromObject(o);
    assert.ok(box.min.z > wall + 0.001, `${o.name} is in the wall`);
    if (box.min.y < 0.9)
      assert.ok(box.max.z < wall + couch.gap, `${o.name} is in the couch`);
  });
  // Each perch balances: its middle is inside the legs and posts that hold it.
  const shelves = named("perch shelf");
  behind.perches.forEach(({ legs, posts }, n) => {
    const shelf = shelves[n],
      middle = shelf.getCenter(new T.Vector3()),
      turn = (a, b) =>
        (b[0] - a[0]) * (middle.z - a[1]) - (b[1] - a[1]) * (middle.x - a[0]),
      around = [...legs, ...posts.map((x) => [x, behind.gap])]
        .map(([x, z]) => [x, z, Math.atan2(z - middle.z, x - middle.x)])
        .sort((a, b) => a[2] - b[2]);
    around.forEach((a, i) =>
      assert.ok(turn(a, around[(i + 1) % around.length]) > 0, "it tips over"),
    );
    // Weight on the front edge is over the front legs, so it stays back.
    assert.ok(shelf.max.z - Math.max(...legs.map(([, z]) => z)) < 0.03);
  });
  for (const post of named("post")) assert.ok(Math.abs(post.min.y) < 0.001);
});
test("the furniture stays out of the baked scene", () => {
  cats.show(scene, "behind");
  cats.show(scene, "none");
  assert.equal(scene.getObjectByName("cat furniture").children.length, 0);
  assert.equal(cats.parse("cat=behind"), "behind");
  assert.equal(cats.parse("cat=constructor"), "none");
});
