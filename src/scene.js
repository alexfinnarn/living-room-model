import {
  height as ceilingY,
  sx,
  sz,
  tvWidth,
  tvHeight,
  ottoman,
  coffeeTable,
} from "./dimensions.js";
import image_tall from "./textures/tall.jpg";
import image_skull from "./textures/skull.jpg";
import image_almond from "./textures/almond.jpg";
import image_woods from "./textures/woods.jpg";
import image_dogs from "./textures/dogs.jpg";
import image_cat from "./textures/cat.jpg";
import image_quilt from "./textures/quilt.jpg";
import image_book from "./textures/book.jpg";
import * as T from "three/webgpu";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const art = {
  tall: image_tall,
  skull: image_skull,
  almond: image_almond,
  woods: image_woods,
  dogs: image_dogs,
  cat: image_cat,
  quilt: image_quilt,
  book: image_book,
};
export const scene = new T.Scene();
// Reports texture loads so the room can redraw and the bake can wait.
export const loading = new T.LoadingManager();
// Shapes that light the bake but are never drawn.
export const bakeOnly = [];
// Footprints as [x, z, half width, half depth] in plan coordinates.
export const obstacles = [];
const tex = new T.TextureLoader(loading),
  M = {},
  geo = {};
function material(c) {
  if (typeof c !== "string") return c;
  if (!M[c]) M[c] = new T.MeshStandardMaterial({ color: c, roughness: 0.88 });
  return M[c];
}
for (const name in art) {
  const map = tex.load(art[name]);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  M[name] = new T.MeshStandardMaterial({ map, roughness: 0.8 });
  // The crops were photographed in dim light. Lift them before lighting them again.
  M[name].color.setScalar(1.6);
}
function texture(draw, w = 512, h = 512) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function grain(color, scale) {
  const map = texture((g, w, h) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 34000; i++) {
      g.fillStyle = i % 2 ? "#ffffff16" : "#00000022";
      g.fillRect(Math.random() * w, Math.random() * h, scale, 1);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(2, 2);
  return new T.MeshStandardMaterial({ map });
}
const charcoal = grain("#53515a", 2),
  teal = grain("#91b9bf", 3),
  red = grain("#992f39", 3),
  wood = grain("#b88a55", 24),
  dark = "#272329",
  black = "#16161b",
  white = "#f6f2e7",
  wall = "#e9dfcb",
  gold = "#b88545";
// Unlit materials shine in the bake. Power sets the light they give out there and
// shown sets how bright the surface itself looks in the room.
function glow(c, power = 1, shown = 1) {
  const m = new T.MeshBasicMaterial({ color: c });
  m.color.multiplyScalar(shown);
  m.userData.power = power / shown;
  return m;
}
// Glossy dark surfaces reflect the room. See the capture in room.js.
export const glossy = [
  Object.assign(material(black), { roughness: 0.5 }),
  Object.assign(material(dark), { roughness: 0.6 }),
];
function obj(parent, geometry, c, x, y, z) {
  const a = new T.Mesh(geometry, material(c));
  a.position.set(x, y, z);
  parent.add(a);
  return a;
}
function group(parent, x, y, z, ry = 0) {
  const a = new T.Group();
  a.position.set(x, y, z);
  a.rotation.y = ry;
  parent.add(a);
  return a;
}
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry(),
  ball = new T.SphereGeometry(1, 24, 16),
  tube = new T.CylinderGeometry(1, 1, 1, 24);
function b(p, x, y, z, w, h, d, c, r = 0) {
  const k = [w, h, d, r],
    shape = r ? (geo[k] ??= new RoundedBoxGeometry(w, h, d, 3, r)) : cube;
  const o = obj(p, shape, c, x, y, z);
  if (!r) o.scale.set(w, h, d);
  return o;
}
function tile(p, x, y, z, w, h, c, rx = 0) {
  const o = obj(p, plane, c, x, y, z);
  o.scale.set(w, h, 1);
  o.rotation.x = rx;
  return o;
}
function cyl(p, x, y, z, r, h, c) {
  const o = obj(p, tube, c, x, y, z);
  o.scale.set(r, h, r);
  return o;
}
function oval(p, x, y, z, w, h, d, c) {
  const o = obj(p, ball, c, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function line(p, a, e, r, c) {
  const v = new T.Vector3(...a),
    q = new T.Vector3(...e),
    o = cyl(p, 0, 0, 0, r, v.distanceTo(q), c);
  o.position.lerpVectors(v, q, 0.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(v).normalize());
  return o;
}
const pi = Math.PI,
  R = pi / 2;
function block(x, z, w, d) {
  obstacles.push([x, z, w / 2, d / 2]);
}
scene.scale.set(sx, 1, sz);
// Room shell. Local positive Z points out from each wall into the room.
const left = group(scene, -2.55, 0, 0, R),
  right = group(scene, 2.55, 0, 0, -R),
  back = group(scene, 0, 0, -2.2),
  front = group(scene, 0, 0, 2.2, pi);
function panel(p, x, w, h = ceilingY, y = h / 2) {
  b(p, x, y, -0.05, w, h, 0.1, wall);
  if (h > 2) b(p, x, 0.054, 0.014, w, 0.108, 0.028, white);
}
panel(back, 0, 5.1);
panel(left, 0, 4.4);
panel(front, 0.51, 4.08);
panel(front, -2.49, 0.12);
panel(front, -1.98, 0.9, ceilingY - 2.1, (ceilingY + 2.1) / 2);
panel(right, -0.76, 2.88);
panel(right, 1.97, 0.46);
panel(right, 1.21, 1.06, ceilingY - 2.1, (ceilingY + 2.1) / 2);
b(scene, 0, ceilingY + 0.05, 0, 5.12, 0.1, 4.4, white);
// Staggered acoustic tiles, with a faint stipple on the face.
const ceiling = texture(
  (g, w, h) => {
    g.fillStyle = "#e7dfd0";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 80000; i++) {
      g.fillStyle = i % 2 ? "#67564726" : "#ffffff44";
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    for (let row = 0; row < 14; row++) {
      for (let col = -1; col < 17; col++) {
        const u = (col + (row % 2) * 0.5) * 100,
          v = row * 100;
        g.strokeStyle = "#998f80";
        g.strokeRect(u, v, 100, 100);
        g.strokeStyle = "#fff7e9";
        g.strokeRect(u + 1, v + 1, 98, 98);
      }
    }
  },
  1700,
  1400,
);
tile(
  scene,
  0,
  ceilingY - 0.003,
  0,
  5.1,
  4.4,
  new T.MeshStandardMaterial({ map: ceiling }),
  R,
);
const floorMap = texture(
  (g, w, h) => {
    for (let i = 0; i < 28; i++)
      for (let j = -1; j < 4; j++) {
        const x = j * 560 + (i % 3) * 176,
          y = i * 64;
        g.fillStyle = "hsl(29 36% " + (44 + Math.random() * 11) + "%)";
        g.fillRect(x, y, 560, 64);
        g.strokeStyle = "#45250d88";
        g.strokeRect(x, y, 560, 64);
        for (let k = 0; k < 210; k++) {
          g.fillStyle = k % 2 ? "#fff4ca15" : "#331a101e";
          g.fillRect(
            x + Math.random() * 440,
            y + Math.random() * 63,
            Math.random() * 120,
            1,
          );
        }
      }
  },
  2048,
  1792,
);
tile(
  scene,
  0,
  0,
  0,
  5.1,
  4.4,
  new T.MeshStandardMaterial({ map: floorMap }),
  -R,
);
function picture(p, x, y, w, h, name) {
  b(p, x, y, 0.026, w + 0.014, h + 0.014, 0.047, dark);
  tile(p, x, y, 0.051, w, h, name);
}
picture(left, 1.58, 1.48, 0.65, 1.25, "tall");
picture(back, -1.17, 1.62, 0.73, 0.94, "skull");
picture(right, -1.44, 1.61, 1.22, 0.99, "almond");
picture(right, -0.21, 1.61, 1, 0.51, "woods");
picture(front, -0.95, 1.82, 0.76, 0.53, "dogs");
b(right, 0.46, 1.42, 0.039, 0.166, 0.11, 0.07, white, 0.013);
b(right, 0.44, 1.43, 0.078, 0.067, 0.05, 0.01, dark);
cyl(right, 0.56, 2.083, 0.039, 0.077, 0.06, white).rotation.x = R;
function windowBlind(parent, x, w, bottom) {
  const p = group(parent, 0, 0, 0);
  p.scale.y = Math.min(1, (ceilingY - 0.115) / 2.24);
  b(p, x, 1.33, 0.034, w, 1.69, 0.055, "#131b24");
  for (let s of [-1, 1])
    b(p, x + (s * w) / 2, 1.33, 0.08, 0.068, 1.77, 0.098, white);
  b(p, x, 2.2, 0.088, w + 0.14, 0.077, 0.14, white);
  b(p, x, 0.485, 0.096, w + 0.18, 0.069, 0.19, white);
  for (let y = 2.15; y > bottom; y -= 0.032)
    b(p, x, y, 0.09, w - 0.062, 0.031, 0.025, "#b2aca7").rotation.x = -0.52;
  for (let s of [-1, 1])
    cyl(
      p,
      x + s * (w * 0.5 - 0.122),
      (bottom + 2.15) / 2,
      0.114,
      0.003,
      2.15 - bottom,
      white,
    );
}
windowBlind(back, 0.81, 1.74, 0.61);
windowBlind(left, 0.53, 1.085, 0.925);
// Entry, fanlight and hall.
const door = group(left, -1.18, 0, 0.032);
b(door, 0, 1.04, 0, 0.91, 2.08, 0.056, "#ddd5c7");
for (let s of [-1, 1]) {
  b(door, s * 0.487, 1.056, 0.04, 0.074, 2.13, 0.067, white);
  for (let y of [0.39, 1.08]) {
    b(door, s * 0.205, y, 0.03, 0.34, 0.59, 0.035, "#c5bcad", 0.015);
    b(door, s * 0.205, y, 0.047, 0.308, 0.553, 0.025, wall, 0.012);
  }
}
b(door, 0, 2.104, 0.04, 1.05, 0.074, 0.067, white);
obj(door, new T.CircleGeometry(0.343, 40, 0, pi), "#444148", 0, 1.52, 0.031);
for (let a = 0; a < 3.15; a += pi / 4)
  line(
    door,
    [0, 1.52, 0.034],
    [0.35 * Math.cos(a), 1.52 + 0.35 * Math.sin(a), 0.034],
    0.012,
    white,
  );
b(door, 0.36, 0.913, 0.077, 0.076, 0.2, 0.064, dark, 0.021);
b(door, 0.29, 0.92, 0.124, 0.17, 0.028, 0.034, black);
oval(door, 0, 1.45, 0.04, 0.024, 0.024, 0.015, gold);
b(left, -0.26, 1.13, 0.019, 0.13, 0.12, 0.038, white);
b(left, -1.15, 0.013, 0.46, 1.03, 0.022, 0.74, charcoal);
for (const [p, x, w] of [
  [right, 1.21, 1.06],
  [front, -1.98, 0.9],
]) {
  const g = group(p, x, 0, 0);
  b(g, 0, 1.1, -1.41, w, 2.2, 0.04, "#292426");
  b(g, 0, 0.0, -0.7, w, 0.02, 1.4, "#664734");
  for (const s of [-1, 1]) {
    b(g, (w * s) / 2, 1.05, -0.7, 0.05, 2.1, 1.4, "#766858");
    b(g, (w * s) / 2, 1.05, 0.02, 0.075, 2.13, 0.062, white);
  }
  b(g, 0, 2.11, 0.026, w + 0.08, 0.07, 0.057, white);
  if (p === right) {
    // Open passage, with a door at the far end and a gold framed mirror.
    b(g, 0, 1.035, -1.37, 0.85, 2.07, 0.035, wall);
    for (const u of [-0.18, 0.18])
      for (const y of [0.43, 1.16, 1.81])
        b(g, u, y, -1.34, 0.302, 0.428, 0.035, white, 0.012);
    b(g, 0.49, 1.19, -0.46, 0.045, 1.41, 0.57, gold);
    b(g, 0.462, 1.19, -0.46, 0.012, 1.35, 0.51, "#83837c");
    // Spill from the rooms beyond the hall.
    const spill = oval(g, 0, 1.95, -0.6, 0.12, 0.05, 0.12, glow("#ffdfba", 9));
    spill.visible = false;
    bakeOnly.push(spill);
    continue;
  }
  const leaf = group(g, -w / 2 + 0.04, 0, 0, 0.61);
  for (const x of [0.325, 0.465])
    line(leaf, [x, 2.04, 0.066], [x, 1.48, 0.069], 0.003, wall);
  line(leaf, [0.24, 1.48, 0.08], [0.55, 1.48, 0.08], 0.018, black);
  for (const x of [0.29, 0.5])
    line(leaf, [x, 1.37, 0.1], [0.397, 1.334, 0.1], 0.024, black);

  b(leaf, 0.39, 1.025, 0, 0.78, 2.05, 0.045, "#cec4b6");
  for (const a of [0.21, 0.57])
    for (const y of [0.45, 1.14, 1.76])
      b(leaf, a, y, 0.029, 0.298, 0.493, 0.032, wall, 0.012);
  oval(leaf, 0.7, 0.97, 0.07, 0.04, 0.04, 0.045, dark);
}
// Sectional, quilt and pillows.
function sofa(p, n) {
  const w = n * 0.78;
  b(p, 0, 0.218, 0.49, w, 0.36, 0.94, charcoal, 0.067);
  b(p, 0, 0.55, 0.119, w, 0.79, 0.216, charcoal, 0.085);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.78;
    b(p, x, 0.454, 0.581, 0.777, 0.19, 0.796, charcoal, 0.073);
    b(p, x, 0.757, 0.195, 0.788, 0.554, 0.266, charcoal, 0.09).rotation.x =
      -0.157;
  }
}
sofa(group(back, 0.72, 0, 0), 4);
sofa(group(right, -0.45, 0, 0), 2);
b(back, -0.876, 0.455, 0.5, 0.205, 0.71, 0.98, charcoal, 0.084);
b(right, 0.35, 0.46, 0.49, 0.198, 0.726, 0.95, charcoal, 0.077);
block(0.68, -1.68, 3.35, 1.06);
block(2.04, -0.4, 1.03, 1.7);
b(back, 0.727, 0.558, 0.64, 0.836, 0.062, 0.68, red, 0.029);
b(back, 0.021, 0.574, 0.652, 0.88, 0.075, 0.66, wall, 0.034);
tile(back, 0.022, 0.613, 0.65, 0.866, 0.65, "quilt", -R);
b(right, -0.231, 0.574, 0.659, 0.847, 0.064, 0.65, teal, 0.031);
b(right, -0.23, 0.431, 0.966, 0.854, 0.327, 0.067, teal, 0.032);
b(right, -0.23, 0.901, 0.426, 0.498, 0.52, 0.186, teal, 0.091).rotation.x =
  -0.393;
tile(right, -0.952, 0.568, 0.58, 0.505, 0.514, "quilt", -R);
// Ottoman in the sofa fabric on short wooden legs.
{
  const { x, z, width, depth, height } = ottoman,
    w = width / sx,
    d = depth / sz,
    p = group(scene, x, 0, z);
  b(p, 0, 0.195, 0, w - 0.02, 0.21, d - 0.02, charcoal, 0.03);
  b(p, 0, height - 0.11, 0, w, 0.22, d, charcoal, 0.075);
  for (const u of [-1, 1])
    for (const v of [-1, 1])
      b(
        p,
        u * (w / 2 - 0.09),
        0.048,
        v * (d / 2 - 0.09),
        0.055,
        0.096,
        0.05,
        wood,
      );
  block(x, z, w, d);
}
// Black coffee table. Turned so the wood grain follows its long side.
{
  const { x, z, width, depth, height } = coffeeTable,
    w = width / sx,
    d = depth / sz,
    p = group(scene, x, 0, z, R),
    ebony = new T.MeshStandardMaterial({
      roughness: 0.5,
      map: texture((g, w, h) => {
        g.fillStyle = "#1a1716";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
          g.fillStyle = i % 3 ? "#0a080866" : "#4a423e2e";
          g.fillRect(
            Math.random() * w * 1.4 - w * 0.4,
            Math.random() * h,
            60 + Math.random() * 260,
            1 + Math.random() * 2,
          );
        }
      }),
    });
  glossy.push(ebony);
  b(p, 0, height - 0.025, 0, d, 0.05, w, ebony, 0.004);
  for (const u of [-1, 1])
    for (const v of [-1, 1])
      b(
        p,
        u * (d / 2 - 0.028),
        (height - 0.05) / 2,
        v * (w / 2 - 0.031),
        0.05 / sz,
        height - 0.05,
        0.05 / sx,
        ebony,
      );
  block(x, z, w, d);
}
// Window bench, cat pillow, coat stand and purifier.
b(left, 0.53, 0.366, 0.305, 1.45, 0.091, 0.477, white, 0.018);
for (const x of [-0.14, 1.2])
  for (const z of [0.132, 0.491])
    b(left, x, 0.18, z, 0.052, 0.36, 0.052, white);
b(left, 0.53, 0.47, 0.304, 1.46, 0.13, 0.49, grain("#b2bdc0", 2), 0.059);
const pillow = group(left, 1.042, 0.731, 0.278, -0.27);
pillow.rotation.x = -0.19;
b(pillow, 0, 0, 0, 0.37, 0.406, 0.161, "#c98042", 0.073);
tile(pillow, 0, 0, 0.082, 0.333, 0.369, "cat");
block(-2.27, -0.53, 0.56, 1.47);
const rack = group(left, -0.38, 0, 0.451);
cyl(rack, 0, 0.97, 0, 0.028, 1.94, dark);
cyl(rack, 0, 0.04, 0, 0.231, 0.058, dark);
for (let i = 0; i < 4; i++) {
  const a = group(rack, 0, 0, 0, i * R);
  line(a, [0, 1.49, 0], [0.18, 1.704, 0], 0.016, dark);
  b(
    a,
    0.146,
    1.129,
    0,
    0.209,
    0.861,
    0.314,
    [black, dark, "#283e43", "#382c32"][i],
    0.091,
  ).rotation.z = 0.1;
}
cyl(rack, 0, 1.91, 0, 0.19, 0.025, black);
oval(rack, 0, 1.94, 0, 0.144, 0.116, 0.14, black);
block(-2.1, 0.38, 0.58, 0.57);
b(left, 0.29, 0.257, 0.902, 0.46, 0.514, 0.21, black, 0.044);
b(left, 0.29, 0.424, 1.01, 0.24, 0.01, 0.008, glow("#395cff"));
block(-1.65, -0.29, 0.22, 0.46);
// Fender CD-100CE. Nut to saddle is 643 mm. Body outline estimated from the clip.
const stand = group(scene, -2.047, 0.098, -1.416);
stand.scale.set(1 / sx, 1, 1 / sz);
const guitar = group(stand, 0, 0, 0, 0.652);
guitar.rotation.x = -0.12;
const outline = new T.Shape();
outline.moveTo(0, 0);
outline.bezierCurveTo(-0.18, -0.01, -0.232, 0.109, -0.16, 0.253);
outline.bezierCurveTo(-0.107, 0.372, -0.226, 0.448, -0.087, 0.49);
outline.lineTo(0.03, 0.503);
outline.bezierCurveTo(0.058, 0.424, 0.155, 0.559, 0.157, 0.415);
outline.bezierCurveTo(0.155, 0.35, 0.102, 0.342, 0.165, 0.233);
outline.bezierCurveTo(0.249, 0.055, 0.12, 0, 0, 0);
obj(
  guitar,
  new T.ExtrudeGeometry(outline, {
    depth: 0.109,
    bevelSize: 0.005,
    bevelThickness: 0.004,
    bevelSegments: 3,
  }),
  "#643d27",
  0,
  0,
  -0.11,
);
obj(guitar, new T.ShapeGeometry(outline), "#ebaf67", 0, 0, 0.006);
for (const [r, z, c] of [
  [0.061, 0.0065, gold],
  [0.055, 0.0075, wall],
  [0.051, 0.0085, black],
])
  obj(guitar, new T.CircleGeometry(r, 48), c, 0, 0.338, z);
oval(guitar, -0.079, 0.262, 0.008, 0.043, 0.085, 0.003, black);
b(guitar, 0, 0.625, 0, 0.052, 0.452, 0.03, "#372422", 0.005);
b(guitar, 0, 0.208, 0.014, 0.148, 0.031, 0.017, dark, 0.005);
b(guitar, 0, 0.208, 0.024, 0.075, 0.005, 0.004, white);
b(guitar, 0, 0.851, 0.017, 0.045, 0.006, 0.008, white);
for (let i = 1; i <= 20; i++)
  b(
    guitar,
    0,
    0.851 - 0.643 * (1 - 2 ** (-i / 12)),
    0.016,
    0.052,
    0.0016,
    0.002,
    "#c9bdb1",
  );
b(guitar, 0, 0.926, 0, 0.08, 0.148, 0.03, wood, 0.011);
for (let i = 0; i < 6; i++) {
  const x = (i - 2.5) * 0.007;
  line(guitar, [x, 0.851, 0.022], [x * 1.55, 0.208, 0.025], 0.00048, "#d5c8be");
  oval(
    guitar,
    i % 2 ? 0.048 : -0.048,
    0.883 + 0.041 * Math.floor(i / 2),
    0,
    0.011,
    0.008,
    0.007,
    white,
  );
}
for (let s of [-1, 1])
  line(guitar, [s * 0.18, -0.09, 0.12], [0, 0.25, -0.14], 0.012, dark);
block(-2.047, -1.416, 0.43, 0.48);
function nightstand(p, x) {
  const a = group(p, x, 0, 0.433);
  b(a, 0, 0.1955, 0, 0.55, 0.391, 0.52, wood, 0.014);
  b(a, 0, 0.733, 0, 0.617, 0.056, 0.592, wood, 0.012);
  for (let s of [-1, 1]) b(a, 0.26 * s, 0.536, 0, 0.027, 0.35, 0.53, wood);
  b(a, 0, 0.198, 0.269, 0.487, 0.289, 0.029, wood, 0.009);
  b(a, 0, 0.23, 0.303, 0.146, 0.02, 0.029, dark);
  for (let i = 0; i < 5; i++)
    b(
      a,
      0.11 - i * 0.055,
      0.494,
      0,
      0.049,
      0.206,
      0.353,
      [dark, wall, red, black, teal][i],
    );
  return a;
}
const desk = nightstand(back, -1.31);
block(-1.31, -1.77, 0.61, 0.6);
b(desk, 0, 0.7655, -0.08, 0.37, 0.009, 0.229, white).rotation.y = -0.3;
for (let i = 0; i < 2; i++) {
  const remote = group(desk, 0.135, 0.7825, 0.15 - i * 0.231, 0.35 - i * 0.8);
  b(remote, 0, 0, 0, 0.073, 0.025, 0.169, dark, 0.01);
  for (let k = 0; k < 5; k++)
    b(remote, 0, 0.014, -0.063 + 0.029 * k, 0.052, 0.004, 0.009, "#928e8c");
}
const table = nightstand(right, 0.76);
table.children.forEach((o) => {
  if (o.material === wood) o.material = material(dark);
});
b(table, 0, 0.959, -0.239, 0.449, 0.4, 0.036, wood, 0.02);
b(table, -0.111, 0.88, 0, 0.16, 0.233, 0.02, gold).rotation.x = -0.15;
block(2.117, 0.76, 0.61, 0.62);
b(table, 0, 0.871, -0.109, 0.47, 0.22, 0.16, black, 0.024);
tile(table, -0.111, 0.88, 0.013, 0.141, 0.22, "book", -0.15);
for (let j = 0; j < 2; j++) {
  cyl(table, 0.122 - j * 0.113, 0.838, 0.153, 0.051, 0.146, j ? red : dark);
  cyl(table, 0.122 - j * 0.113, 0.916, 0.153, 0.055, 0.01, white);
}
cyl(table, -0.179, 0.8355, 0.194, 0.069, 0.149, glow("#fff1c3", 3, 2));
// Floor lamp, stereo and stacked cartons.
const LAMP = 17;
// A weak ceiling light keeps the far side readable. Its position is a guess.
const fill = obj(
  scene,
  new T.CircleGeometry(0.3, 32),
  glow("#fff1de", 11),
  0.22,
  ceilingY - 0.02,
  0.222,
);
fill.rotation.x = R;
fill.visible = false;
bakeOnly.push(fill);
const lamp = group(scene, -2.204, 0, -1.96);
cyl(lamp, 0, 0.88, 0, 0.012, 1.76, black);
for (let i = 0; i < 5; i++) {
  const a = group(lamp, 0, 0, 0, (i * 2 * pi) / 5);
  const arm = new T.QuadraticBezierCurve3(
    new T.Vector3(0, 1.52, 0),
    new T.Vector3(0.025, 1.75, 0),
    new T.Vector3(0.202, 1.91, 0),
  );
  obj(a, new T.TubeGeometry(arm, 16, 0.008, 8, false), dark, 0, 0, 0);
  obj(
    a,
    new T.CylinderGeometry(0.083, 0.033, 0.139, 24),
    glow("#fff1de", LAMP, 6),
    0.209,
    1.947,
    0,
  ).rotation.z = -0.42;
  oval(a, 0.236, 2.01, 0, 0.051, 0.059, 0.05, glow("#fff1de", LAMP, 6));
}
b(back, -1.926, 0.598, 0.232, 0.54, 1.195, 0.405, black, 0.023);
b(back, -1.926, 1.19, 0.232, 0.613, 0.127, 0.455, dark, 0.016);
for (let i = 0; i < 3; i++)
  b(
    back,
    -1.926 + i * 0.043,
    1.287 + i * 0.057,
    0.242,
    0.45 - i * 0.083,
    0.057,
    0.299,
    [wood, red, dark][i],
    0.009,
  );
block(-1.925, -1.97, 0.58, 0.435);
const carton = group(scene, -1.189, 0, -0.796, -0.43);
for (let i = 0; i < 2; i++) {
  const a = group(carton, 0, 0.208 + i * 0.415, 0, i * 0.21);
  b(a, 0, 0, 0, 0.422, 0.414, 0.346, i ? "#ddd8cb" : "#99764e", 0.005);
  b(a, 0, 0.209, 0, 0.422, 0.002, 0.061, "#b9aa90");
  b(a, 0, 0.166, 0.174, 0.409, 0.046, 0.002, dark);
  b(a, 0.096, -0.036, 0.175, 0.139, 0.158, 0.002, "#75848c");
  for (let k = 0; k < 6; k++)
    b(
      a,
      -0.089,
      0.069 - 0.017 * k,
      0.175,
      0.155 - k * 0.012,
      0.007,
      0.003,
      dark,
    );
}
block(-1.189, -0.796, 0.54, 0.52);
// TV, console and hooks by entry.
// Open media stand with consoles, books, papers and remotes.
for (const y of [0.055, 0.281, 0.494])
  b(front, 0.114, y, 0.247, 1.76, 0.04, 0.416, black, 0.006);
for (const u of [-0.744, -0.18, 0.408, 0.972])
  b(front, u, 0.248, 0.246, 0.038, 0.496, 0.405, black);
b(front, 0.114, 0.27, 0.05, 1.73, 0.44, 0.019, dark);
b(front, 0.097, 0.348, 0.324, 0.31, 0.088, 0.204, white, 0.012);
b(front, 0.076, 0.353, 0.428, 0.2, 0.004, 0.004, black);
for (const u of [0.049, 0.155])
  oval(front, u, 0.422, 0.346, 0.055, 0.039, 0.07, white);
for (const u of [-0.48, 0.71, 0.1])
  for (let i = 0; i < 4; i++) {
    const y = (u === 0.1 ? 0.0925 : 0.3185) + i * 0.038;
    b(
      front,
      u,
      y,
      0.29,
      0.263,
      0.035,
      0.268,
      [red, teal, wall, dark][i],
    ).rotation.y = 0.07 * i;
  }
for (const u of [-0.648, 0.821]) {
  b(front, u, 0.52, 0.342, 0.165, 0.01, 0.144, white).rotation.y = 0.23;
  b(front, u, 0.541, 0.34, 0.064, 0.026, 0.121, dark, 0.006).rotation.y = -0.27;
}
b(front, 0.114, 0.5405, 0.306, 0.576, 0.053, 0.221, dark);
b(
  front,
  0.114,
  1.012,
  0.226,
  (tvWidth + 0.024) / sx,
  tvHeight + 0.024,
  0.056,
  black,
  0.017,
);
const glass = new T.MeshStandardMaterial({ color: "#08080b", roughness: 0.12 });
glossy.push(glass);
tile(front, 0.114, 1.014, 0.256, tvWidth / sx, tvHeight, glass);
b(front, 0.114, 0.62, 0.221, 0.152, 0.13, 0.042, black);
block(-0.114, 1.965, 1.78, 0.47);
b(front, 0.887, 1.035, 0.092, 0.274, 1.05, 0.165, "#af8b5a");
for (let i = 0; i < 2; i++)
  obj(
    front,
    new T.TorusGeometry(0.124, 0.033, 12, 48),
    black,
    0.863,
    1.985 - 0.268 * i,
    0.157,
  );
line(front, [0.4, 2.08, 0.12], [1.32, 2.08, 0.12], 0.007, black);
oval(front, 0.863, 1.852, 0.19, 0.044, 0.044, 0.037, dark);
b(front, 1.53, 1.435, 0.054, 0.957, 0.082, 0.052, wood);
for (let i = 0; i < 4; i++)
  line(
    front,
    [1.15 + i * 0.243, 1.41, 0.092],
    [1.15 + i * 0.243, 1.49, 0.123],
    0.011,
    black,
  );
b(
  front,
  1.179,
  0.814,
  0.171,
  0.262,
  1.226,
  0.188,
  "#713337",
  0.089,
).rotation.z = 0.051;
for (let i = 0; i < 9; i++)
  b(front, 1.746, 1.37 - i * 0.091, 0.166, 0.398, 0.119, 0.19, black, 0.056);
for (const u of [1.534, 1.96])
  b(front, u, 1.008, 0.227, 0.123, 0.735, 0.142, dark, 0.055).rotation.z =
    u > 1.7 ? 0.12 : -0.12;
oval(front, 1.394, 1.344, 0.218, 0.115, 0.112, 0.099, "#be182b");
oval(front, 1.394, 1.258, 0.285, 0.109, 0.022, 0.108, "#a5182b").rotation.x =
  0.46;
// Textured foam roller and mat beside the console.
b(scene, -0.56, 0.008, 1.403, 1.19, 0.012, 0.674, "#302e2c");
cyl(scene, -0.767, 0.209, 1.59, 0.079, 0.397, "#afa83b");
cyl(scene, -0.767, 0.409, 1.59, 0.061, 0.003, black);
for (let i = 0; i < 13; i++)
  cyl(
    scene,
    -0.767 + 0.075 * Math.sin(i * 0.483),
    0.21,
    1.59 + 0.075 * Math.cos(i * 0.483),
    0.011,
    0.392,
    "#c4b84c",
  );
block(-0.767, 1.59, 0.164, 0.164);
block(-1.49, 2.042, 0.94, 0.32);
// Cross-braced bench and separate shoe rack.
for (const u of [-0.14, 1.2])
  line(left, [u, 0.045, 0.149], [1.06 - u, 0.337, 0.149], 0.014, white);
for (const y of [0.08, 0.284, 0.51])
  b(left, -0.036, y, 0.592, 0.421, 0.026, 0.323, black);
for (const u of [-0.23, 0.16])
  for (const v of [0.45, 0.738]) b(left, u, 0.26, v, 0.022, 0.52, 0.022, dark);
block(-1.958, 0.036, 0.323, 0.421);
function shoes(x, z, yaw, sole, upper) {
  const pair = group(scene, x, 0, z, yaw);
  for (const u of [-0.069, 0.069]) {
    b(pair, u, 0.025, 0, 0.11, 0.049, 0.283, sole, 0.024);
    oval(pair, u, 0.062, 0, 0.054, 0.043, 0.138, upper);
    oval(pair, u, 0.084, -0.06, 0.055, 0.044, 0.071, upper);
    oval(pair, u, 0.115, -0.067, 0.039, 0.018, 0.05, black);
    for (let i = 0; i < 3; i++)
      line(
        pair,
        [u - 0.029, 0.101, 0.004 + i * 0.017],
        [u + 0.029, 0.101, 0.011 + i * 0.017],
        0.003,
        sole,
      );
  }
}
shoes(-1.527, 0.368, 0.275, wall, black);
shoes(-0.846, 0.632, 0.22, "#714924", "#412a1d");
// Braided round rug. The concentric stitching is drawn once on load.
const rug = texture(
  (g, w, h) => {
    g.translate(w / 2, h / 2);
    g.fillStyle = "#c8b399";
    g.fillRect(-512, -512, 1024, 1024);
    for (let r = 4; r <= 512; r += 9) {
      g.beginPath();
      g.arc(0, 0, r, 0, 2 * pi);
      g.lineWidth = 10;
      g.strokeStyle = r > 447 ? "#8b887d" : "#ab967c";
      g.stroke();
      g.strokeStyle = r > 447 ? "#dedbd1" : "#e4ceb0";
      g.lineWidth = 6;
      g.lineCap = "round";
      g.beginPath();
      for (let j = 0; j < Math.floor(0.57 * r); j++) {
        const t = (j * 2 * pi) / Math.floor(0.57 * r);
        g.moveTo((r - 2) * Math.cos(t), (r - 2) * Math.sin(t));
        g.lineTo((r + 2) * Math.cos(t + 5 / r), (r + 2) * Math.sin(t + 5 / r));
      }
      g.stroke();
    }
  },
  1024,
  1024,
);
obj(
  scene,
  new T.CircleGeometry(0.836, 96),
  new T.MeshStandardMaterial({ map: rug }),
  0.192,
  0.013,
  0.352,
).rotation.x = -R;
obj(
  scene,
  new T.CylinderGeometry(0.836, 0.836, 0.013, 96, 1, true),
  "#8b887d",
  0.192,
  0.0065,
  0.352,
);
// Scratching post, floor register and a black cat at the hall.
const post = group(scene, 1.85, 0, 1.537);
b(post, 0, 0.025, 0, 0.421, 0.046, 0.421, wood);
b(post, 0, 0.439, 0, 0.151, 0.819, 0.151, "#bd9b73");
for (let i = 0; i < 34; i++)
  b(post, 0, 0.061 + 0.023 * i, 0, 0.156, 0.012, 0.156, "#d5ba94");
b(post, 0, 0.86, 0, 0.215, 0.041, 0.215, wood);
block(1.85, 1.537, 0.421, 0.421);
b(scene, 1.172, 0.009, 2.03, 0.59, 0.014, 0.288, black);
for (let i = 0; i < 26; i++)
  b(scene, 0.902 + i * 0.021, 0.018, 2.03, 0.006, 0.006, 0.261, "#534e47");
const cat = group(scene, 2.243, 0, 1.268, -1.91);
const fur = "#1e1b21";
oval(cat, 0, 0.247, 0, 0.105, 0.124, 0.226, fur);
for (const u of [-0.062, 0.062])
  for (const v of [-0.123, 0.133]) {
    oval(cat, u, 0.137, v, 0.035, 0.129, 0.038, fur);
    oval(cat, u, 0.028, v + 0.014, 0.036, 0.028, 0.055, fur);
  }
oval(cat, 0, 0.36, 0.186, 0.105, 0.099, 0.093, fur);
for (const u of [-0.059, 0.059]) {
  obj(
    cat,
    new T.ConeGeometry(0.049, 0.111, 12),
    fur,
    u,
    0.443,
    0.176,
  ).rotation.z = -u * 5;
  oval(cat, u * 0.67, 0.371, 0.272, 0.017, 0.012, 0.008, glow("#c7c958"));
  oval(cat, u * 0.67, 0.371, 0.279, 0.004, 0.01, 0.004, black);
}
oval(cat, 0, 0.341, 0.28, 0.011, 0.007, 0.006, "#766265");
obj(
  cat,
  new T.TubeGeometry(
    new T.CatmullRomCurve3(
      [
        [0, 0.26, -0.15],
        [0.05, 0.38, -0.273],
        [0.064, 0.6, -0.31],
        [0.025, 0.704, -0.28],
        [-0.04, 0.735, -0.252],
      ].map((v) => new T.Vector3(...v)),
    ),
    24,
    0.028,
    10,
    false,
  ),
  fur,
  0,
  0,
  0,
);
block(2.243, 1.268, 0.466, 0.215);
scene.updateMatrixWorld(true);
// Every surface that receives baked light, in a stable order.
export const lit = [];
scene.traverse((o) => {
  if (o.isMesh && !o.material.isMeshBasicMaterial) lit.push(o);
});
// Starting points as [x, z, yaw, pitch] in plan coordinates.
export const views = [
  [-1.01, 1.13, -0.628, -0.244],
  [-1.075, 0.267, 0.505, -0.446],
  [1.1, 0.04, 2.55, -0.22],
  [0.05, 0.12, 0.337, -0.166],
  [0.64, 1.19, -1.68, -0.23],
];
// Whether a person fits at a point, with 128 mm of clearance around furniture.
export function free(a, c) {
  return (
    Math.abs(a) < 2.39 &&
    Math.abs(c) < 2.038 &&
    !obstacles.some(
      ([u, v, w, h]) =>
        Math.abs(a - u) < w + 0.128 / sx && Math.abs(c - v) < h + 0.128 / sz,
    )
  );
}
