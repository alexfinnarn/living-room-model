// Puts today's container and the chosen options together, and says where a
// person can walk.
import * as T from "three/webgpu";
import { coop, door, floor, framing, length, width } from "./dimensions.js";
import {
  buildCoop,
  buildPaint,
  buildSiding,
  clad,
  cutsFor,
  paintKit,
} from "./options.js";
import { buildSite, groundAt } from "./site.js";
import {
  buildBaseBoards,
  buildBrackets,
  buildDoor,
  buildRoof,
  buildShell,
  buildWindows,
  createKit,
} from "./today.js";

const L = length / 2,
  W = width / 2,
  body = 0.28;

export function createWorld(pictures) {
  const kit = createKit(pictures),
    root = new T.Group(),
    site = buildSite(pictures);
  // Little daylight reaches the inside, which the sky's light cannot know.
  for (const name of ["inside", "planks"]) kit[name].envMapIntensity = 0.45;
  root.add(site);
  let container, leaf;
  function show(state) {
    container?.traverse((o) => o.geometry?.dispose());
    container?.removeFromParent();
    container = new T.Group();
    container.name = "container";
    const painted = paintKit(kit, state),
      shell = buildShell(painted, cutsFor(state));
    container.add(
      shell,
      buildPaint(kit, painted, shell),
      buildRoof(kit),
      buildBaseBoards(kit),
      buildBrackets(kit),
    );
    leaf = buildDoor(container, kit);
    buildWindows(container, kit);
    container.add(buildSiding(kit, state), buildCoop(kit, state, groundAt));
    root.add(container);
    return container;
  }
  return {
    root,
    show,
    // 0 is shut and 1 is wide open. It opens into the container.
    swing: (open) => (leaf.rotation.y = -open * 1.75),
  };
}

const within = (x, z, [x0, x1], [z0, z1]) =>
  x > x0 && x < x1 && z > z0 && z < z1;
export const inside = (x, z) => Math.abs(x) < L && Math.abs(z) < W + 0.05;
// Whether someone could stand here.
export function free(x, z, state) {
  if (Math.abs(x) > 26 || z < -22 || z > 18.5) return false;
  const half = door.leaf / 2 - 0.2,
    doorway = within(
      x,
      z,
      [door.x - half, door.x + half],
      [W - body - 0.1, W + 0.6],
    );
  if (doorway) return true;
  const indoors = within(x, z, [-L + 0.35, L - 0.4], [-W + body, W - body]);
  if (state.coop === "on") {
    const covered = clad(state) ? framing : 0,
      { run, nests, partition } = coop;
    if (
      within(
        x,
        z,
        [run.x[0] - body, run.x[1] + body],
        [-W - covered - run.depth - body, -W],
      )
    )
      return false;
    if (
      within(
        x,
        z,
        [nests.x - nests.width / 2 - body, nests.x + nests.width / 2 + body],
        [W, W + covered + nests.depth + body],
      )
    )
      return false;
    if (indoors && Math.abs(x - partition) < 0.2 && Math.abs(z) > 0.3)
      return false;
    // Perches fill the far end.
    if (indoors && x < -4.3) return false;
  }
  if (indoors) return true;
  const skin = body + (clad(state) ? framing : 0.05);
  return !within(x, z, [-L - skin, L + skin], [-W - skin, W + skin]);
}
export const standingAt = (x, z) => (inside(x, z) ? floor : groundAt(x, z));

// Views: x, z, yaw, pitch.
export const views = [
  [8.6, 5.6, 0.86, -0.02],
  [0, 10.6, 0, 0.0],
  [-6.6, -8.2, -2.55, 0],
  [13.2, 0.6, 1.63, 0.03],
  [-3.6, -0.2, -1.5, -0.08],
];
