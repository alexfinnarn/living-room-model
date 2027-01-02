// Cat furniture to try out. Nothing here exists yet, and every size is a proposal
// in metres. It stays out of scene.js, so the baked light still fits the room.
// That light does not know about it either: it is lit from the room's reflection
// and casts no shadows until an idea is chosen and baked.
import * as T from "three/webgpu";
import { couch, inch, length, sx, sz } from "./dimensions.js";

export const ideas = {
  none: { name: "None" },
  behind: { name: "Behind couch" },
};
export const parse = (text) => {
  const idea = new URLSearchParams(text).get("cat");
  return Object.hasOwn(ideas, idea ?? "") ? idea : "none";
};

const wall = -length / 2,
  // A 2x4 is really 1.5 x 3.5 in.
  [thin, wide] = [1.5 * inch, 3.5 * inch];

// Told: it stands on its own behind the couch, with nothing fixed to the wall,
// and has two perches that connect, the higher one past the window.
// The ramp is a 2x4 lying flat in the gap behind the end table and the couch. It
// has to be over the couch back before the window trim begins. There it meets a
// 2x4 post, which it braces, and a wider deck resting on the couch back. A cat
// comes up through the space between the low perch and the bridge.
const front = wall + 0.35,
  rear = wall + 0.17;
export const behind = {
  // Along the back wall, with its height at each end.
  ramp: { from: [-1.27, 0.02], to: [-0.13, 1.01], width: wide, thick: thin },
  // Middle of the gap, where the ramp and the posts stand.
  gap: wall + couch.gap / 2,
  post: [thin, wide],
  // The cushions reach 1.05 m. The decks stay clear of the blinds.
  deck: { z: [wall + 0.15, wall + 0.37], top: 1.08, thick: 0.025 },
  // A 2x8, with its ends as [x, height].
  bridge: { from: [0.25, 1.52], to: [1.46, 1.8], width: 7.25 * inch },
  // `x` is the middle. Posts stand on the floor, legs on the deck. `shut` is the
  // end with a rim, away from where the cat comes in.
  perches: [
    {
      ...{ x: -0.365, top: 1.5, shut: -1, deck: [-0.63, 0.45] },
      posts: [-0.108],
      legs: [
        [-0.605, rear],
        [-0.605, front],
        [-0.13, front],
      ],
    },
    {
      ...{ x: 1.72, top: 1.8, shut: 1, deck: [1.46, 1.98] },
      posts: [1.5, 1.94],
      legs: [
        [1.485, front],
        [1.955, front],
      ],
    },
  ],
  perch: { width: 0.52, depth: 0.36, rim: 0.07 },
};
export const slope = ({ from, to }) =>
  Math.atan2(to[1] - from[1], to[0] - from[0]);

const material = (color) =>
    new T.MeshStandardMaterial({ color, roughness: 0.95 }),
  wood = material("#b88a55"),
  carpet = material("#8f8172"),
  cushion = material("#d8cbb2");
export const materials = [wood, carpet, cushion];

function buildBehind(box) {
  const { ramp, gap, post, deck, bridge, perches, perch } = behind,
    { width: w, depth: d, rim } = perch,
    z = wall + 0.005 + d / 2,
    over = (deck.z[0] + deck.z[1]) / 2;
  // A board whose top runs between two points along the wall, with strips to grip.
  function slant(name, { from, to, width }, thick, at, look, grip) {
    const angle = slope({ from, to }),
      long = Math.hypot(to[0] - from[0], to[1] - from[1]),
      board = box(
        name,
        [long, thick, width],
        [
          (from[0] + to[0]) / 2,
          (from[1] + to[1]) / 2 - thick / 2 / Math.cos(angle),
          at,
        ],
        look,
      ),
      grips = Math.round(long / 0.1);
    board.rotation.z = angle;
    for (let i = 1; i < grips; i++)
      box(
        "grip",
        [0.02, 0.01, width - 0.01],
        [(i / grips - 0.5) * long, thick / 2 + 0.005, 0],
        grip,
        board,
      );
  }
  const leg = (x, at, top) =>
    box(
      "leg",
      [0.035, top - deck.top, 0.035],
      [x, (top + deck.top) / 2, at],
      wood,
    );
  slant("ramp", ramp, ramp.thick, gap, wood, carpet);
  const lane = deck.z[0] + bridge.width / 2;
  slant("bridge", bridge, thin, lane, wood, carpet);
  // The bridge rests on two legs at the low end and on the high perch.
  for (const s of [-1, 1])
    leg(
      bridge.from[0] + 0.03,
      lane + s * (bridge.width / 2 - 0.02),
      bridge.from[1] - thin,
    );
  for (const { x, top, shut, deck: along, posts, legs } of perches) {
    const under = top - 0.06;
    box(
      "deck",
      [along[1] - along[0], deck.thick, deck.z[1] - deck.z[0]],
      [(along[0] + along[1]) / 2, deck.top - deck.thick / 2, over],
      carpet,
    );
    for (const at of posts) {
      box("post", [post[0], under, post[1]], [at, under / 2, gap], wood);
      // Like a shelf bracket, but screwed to the post instead of the wall. It is
      // short, because a cat coming off the ramp needs the space below it.
      const side = Math.sign(x - at);
      box(
        "brace",
        [0.15, 0.03, 0.04],
        [at + side * 0.07, under - 0.06, gap],
        wood,
      ).rotation.z = (side * Math.PI) / 4;
    }
    for (const [at, depth] of legs) leg(at, depth, under);
    // The perch, with a rim on three sides. The cat comes in at the open end.
    box("perch shelf", [w, 0.03, d], [x, top - 0.045, z], wood);
    box(
      "perch",
      [w - 0.02, 0.03, d - 0.04],
      [x - shut * 0.01, top - 0.015, z],
      cushion,
    );
    for (const s of [-1, 1])
      box(
        "perch rim",
        [w, rim + 0.03, 0.02],
        [x, top + rim / 2 - 0.015, z + s * (d / 2 - 0.01)],
        wood,
      );
    box(
      "perch rim",
      [0.02, rim + 0.03, d - 0.04],
      [x + shut * (w / 2 - 0.01), top + rim / 2 - 0.015, z],
      wood,
    );
  }
}

// Swap in one idea.
export function show(scene, idea) {
  scene.getObjectByName("cat furniture")?.removeFromParent();
  const group = new T.Group();
  group.name = "cat furniture";
  // The room is stretched sideways. Undo that to work in metres.
  group.scale.set(1 / sx, 1, 1 / sz);
  const box = (name, [w, h, d], [x, y, z], look, parent = group) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), look);
    mesh.name = name;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  if (idea === "behind") buildBehind(box);
  scene.add(group);
  group.updateMatrixWorld(true);
  return group;
}
