import {
  height as ceilingY,
  sx,
  sz,
  tvWidth,
  tvHeight,
  ottoman,
  coffeeTable,
  mediaStand,
  scratchingPost,
} from "./dimensions.js";
import image_tall from "./textures/tall.jpg";
import image_skull from "./textures/skull.jpg";
import image_almond from "./textures/almond.jpg";
import image_woods from "./textures/woods.jpg";
import image_dogs from "./textures/dogs.jpg";
import image_cat from "./textures/cat.jpg";
import image_quilt from "./textures/quilt.jpg";
import image_book from "./textures/book.jpg";
import { postRadius, postTop, pegs, legs } from "./coatstand.js";
import { hangCoats } from "./coats.js";
import shape_hoodie from "./cloth/hoodie.bin";
import shape_puffer from "./cloth/puffer.bin";
import shape_shell from "./cloth/shell.bin";
import { cloth } from "./cloth.js";
import * as T from "three/webgpu";
import { fold, padding } from "./quilt.js";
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
  gold = "#b88545",
  mahogany = "#4f3a33";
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
  Object.assign(material(mahogany), { roughness: 0.55 }),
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
// Sectional, quilt, throw and pillows.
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
// Add a fold of cloth centred on x, z. See quilt.js for the shape.
function drape(p, x, z, w, d, t, c, { base, bend, puff = () => 0, reach }) {
  const rest = (a, e) => base(a + x, e + z);
  return obj(p, fold(w, d, t, { base: rest, bend, puff, reach }), c, x, 0, z);
}
// Quilt from reference 2330, folded over so its red backing shows at one end.
// Each layer rests on the seat and on the layers below it.
{
  const p = group(back, 0.32, 0, 0.645, 0.035),
    ramp = T.MathUtils.smoothstep,
    // Top of the seat. It dips at the seams and rounds off at the front.
    seat = (x, z) => {
      const over = Math.max(0, z + 0.645 - 0.906),
        seam = (x + 0.38) / 0.78;
      return (
        0.475 +
        Math.sqrt(Math.max(0, 0.073 ** 2 - over ** 2)) -
        0.014 * Math.exp(-((16 * (seam - Math.round(seam))) ** 2))
      );
    },
    wavy = (x, z) => [
      x + 0.007 * Math.sin(11 * z + 1),
      z + 0.009 * Math.sin(8 * x + 0.6) + 0.004 * Math.sin(19 * x),
    ],
    slant = (x, z) => [
      x + 0.02 * Math.sin(7 * z),
      z - 0.3 * (x + 0.2) * ramp(z, -0.29, 0.29),
    ],
    diamonds = (u, v) => 0.013 * padding(3 * u, 5 * v);
  // Red cotton with pale stitches and the cream lining of the open edge.
  const backing = new T.MeshStandardMaterial({
    map: texture((g, w, h) => {
      g.fillStyle = "#8e2433";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 12000; i++) {
        g.fillStyle = i % 2 ? "#d8808a38" : "#4a081438";
        g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      for (const [width, color] of [
        [22, "#4a081420"],
        [8, "#4a081440"],
        [1.2, "#e9b9b090"],
      ]) {
        g.lineWidth = width;
        g.strokeStyle = color;
        g.beginPath();
        for (let i = -5; i < 3; i++)
          for (const y of [0, h]) {
            g.moveTo((i * w) / 3, y);
            g.lineTo(((i + 5) * w) / 3, h - y);
          }
        g.stroke();
      }
      g.fillStyle = "#d9cbb4";
      g.strokeStyle = "#3d0a14";
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(w * 0.9, h * 0.1);
      g.quadraticCurveTo(w * 0.93, h * 0.32, w * 0.9, h * 0.52);
      g.quadraticCurveTo(w * 0.885, h * 0.3, w * 0.9, h * 0.1);
      g.stroke();
      g.fill();
    }),
  });
  // Lower fold. Its left end shows the backing behind and patchwork in front.
  drape(p, -0.1, -0.13, 0.74, 0.3, 0.034, backing, { base: seat, bend: wavy });
  drape(p, -0.095, 0.115, 0.73, 0.25, 0.032, "quilt", {
    base: seat,
    bend: wavy,
  });
  // Turned end. The far corner leans up against the back cushion and a layer
  // below it fills the gap.
  drape(p, 0.595, -0.09, 0.36, 0.36, 0.04, backing, {
    base: seat,
    bend: slant,
  });
  drape(p, 0.565, -0.01, 0.4, 0.55, 0.042, backing, {
    base: (x, z) =>
      seat(x, z) +
      0.04 * ramp(x, 0.4, 0.5) * (1 - ramp(z, 0, 0.12)) +
      0.075 * ramp(x, 0.38, 0.72) * (1 - ramp(z, -0.3, 0.12)),
    bend: slant,
    puff: diamonds,
  });
  // Upper fold. The picture spans 2.56 by 1.86 blocks, stitched in thirds.
  drape(p, 0, 0, 0.9, 0.58, 0.04, "quilt", {
    base: (x, z) =>
      seat(x, z) +
      0.03 * (1 - ramp(z, 0.19, 0.27)) * (1 - ramp(x, 0.2, 0.36)) +
      0.052 * ramp(x, 0.26, 0.42),
    bend: wavy,
    puff: (u, v) =>
      0.011 * padding(3 * (2.56 * u - 0.5), 3 * (1.86 * v - 0.62)) +
      0.007 * Math.sin(9 * u + 4 * v + 1) +
      0.006 * Math.sin(8 * v - 7 * u) -
      0.016 * Math.exp(-((u - 0.4) ** 2 + (v - 0.62) ** 2) / 0.008),
    reach: [0.03, 0.07],
  }).name = "quilt";
}
// Argyle throw left crumpled in the corner beside the pillow.
{
  const p = group(right, -0.945, 0, 0.6, 0.12),
    seat = () => 0.546,
    limp = (x, z) => [
      x + 0.022 * Math.sin(9 * z + 0.5) + 0.008 * Math.sin(23 * z),
      z + 0.02 * Math.sin(10 * x + 2) + 0.008 * Math.sin(27 * x + 1),
    ];
  const argyle = new T.MeshStandardMaterial({
    map: texture((g, w, h) => {
      const n = 5,
        s = w / n;
      g.fillStyle = "#cbab7c";
      g.fillRect(0, 0, w, h);
      for (let j = 0; j <= 2 * n; j++)
        for (let i = 0; i <= n; i++) {
          const x = (i + (j % 2) / 2) * s,
            y = (j * s) / 2;
          g.fillStyle =
            j % 2 ? "#27345a" : ["#d9cba9", "#85776b"][(i + j / 2) % 2];
          g.beginPath();
          g.moveTo(x, y - s / 2);
          g.lineTo(x + s / 2, y);
          g.lineTo(x, y + s / 2);
          g.lineTo(x - s / 2, y);
          if (j % 2 === 0 || (i + (j - 1) / 2) % 2) g.fill();
        }
      g.strokeStyle = "#efe6d0";
      g.lineWidth = 2;
      g.setLineDash([9, 7]);
      g.beginPath();
      for (let i = -n; i < n; i++)
        for (const y of [0, h]) {
          g.moveTo((i + 0.25) * s, y);
          g.lineTo((i + 0.25) * s + h, h - y);
        }
      g.stroke();
      // Whipped hem and fleece.
      g.strokeStyle = "#e6d6b4";
      g.lineWidth = 16;
      g.setLineDash([4, 3]);
      g.strokeRect(8, 8, w - 16, h - 16);
      for (let i = 0; i < 20000; i++) {
        g.fillStyle = i % 2 ? "#ffffff16" : "#00000020";
        g.fillRect(Math.random() * w, Math.random() * h, 3, 2);
      }
    }),
  });
  const crease = (a) => (0.5 + 0.5 * Math.sin(a)) ** 3;
  drape(p, -0.02, 0.035, 0.52, 0.48, 0.026, argyle, { base: seat, bend: limp });
  drape(p, 0.02, 0.02, 0.44, 0.44, 0.022, argyle, {
    base: () => seat() + 0.026,
    bend: limp,
    puff: (u, v) =>
      0.03 * crease(9 * u + 5 * v + 1.5 * Math.sin(5 * v)) +
      0.02 * crease(11 * v - 6 * u + 2 * Math.sin(4 * u) + 2),
  });
}
b(right, -0.231, 0.574, 0.659, 0.847, 0.064, 0.65, teal, 0.031);
b(right, -0.23, 0.431, 0.966, 0.854, 0.327, 0.067, teal, 0.032);
b(right, -0.23, 0.901, 0.426, 0.498, 0.52, 0.186, teal, 0.091).rotation.x =
  -0.393;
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
rack.name = "coat stand";
// Its parts are in metres. See coatstand.js.
rack.scale.set(1 / sz, 1, 1 / sx);
line(rack, [0, 0.4, 0], [0, postTop, 0], postRadius, mahogany);
cyl(rack, 0, 1.377, 0, postRadius + 0.0004, 0.003, black);
for (const { base, tip } of Object.values(pegs))
  line(rack, base, tip, 0.011, mahogany);
for (const [from, to] of Object.values(legs))
  line(rack, from, to, 0.016, mahogany);
hangCoats(rack, { obj, oval, texture });
block(-2.106, 0.372, 0.618, 0.55);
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
// Two-bay media stand in black wood. Built in metres, with local X toward the entry
// door and Z = 0 at the centre of its depth.
const media = group(front, -mediaStand.x, 0, 2.2 - mediaStand.z);
media.scale.set(1 / sx, 1, 1 / sz);
{
  const { x, z, width, depth, height } = mediaStand,
    ash = new T.MeshStandardMaterial({
      roughness: 0.5,
      map: texture((g, w, h) => {
        g.fillStyle = "#1b1b1e";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 2600; i++) {
          const u = Math.random() * w,
            v = Math.random() * h,
            long = 30 + Math.random() * 150;
          g.fillStyle = i % 3 ? "#08080a55" : "#55555c30";
          for (const s of [0, w]) g.fillRect(u - s, v, long, 1);
        }
      }),
    });
  ash.map.wrapS = ash.map.wrapT = T.RepeatWrapping;
  glossy.push(ash);
  // A board at true size. The grain follows its length and repeats every 0.6 m.
  const board = (x, y, z, w, h, d) => {
    const shape = new T.BoxGeometry(w, h, d),
      { position, uv } = shape.attributes,
      upright = h > w;
    for (let i = 0; i < uv.count; i++) {
      const p = new T.Vector3().fromBufferAttribute(position, i),
        face = Math.floor(i / 8),
        a = face ? p.x : p.z,
        c = face === 1 ? p.z : p.y,
        [along, across] = upright && face !== 1 ? [c, a] : [a, c];
      uv.setXY(i, along / 0.6 + x + y, across / 0.6 + x - y);
    }
    return obj(media, shape, ash, x, y, z);
  };
  const lip = 0.02,
    slab = 0.022,
    leg = 0.052,
    under = height - slab,
    side = width / 2 - lip - leg / 2,
    face = depth / 2 - lip,
    bay = side - leg / 2 - leg / 2;
  board(0, height - slab / 2, 0, width, slab, depth);
  for (const u of [-1, 1]) {
    for (const v of [-1, 1])
      board(u * side, under / 2, v * (face - leg / 2), leg, under, leg);
    board(u * side, (under + 0.04) / 2, 0, 0.018, under - 0.04, 2 * face - leg);
  }
  // Rails above and below the openings, and the upright between them.
  board(0, under - 0.021, face - 0.014, 2 * side - leg, 0.042, 0.02);
  board(0, 0.08, face - 0.014, 2 * side - leg, 0.08, 0.02);
  board(0, (under + 0.046) / 2, 0, leg, under - 0.046, 2 * face);
  board(
    0,
    (under + 0.04) / 2,
    0.006 - face,
    2 * side - leg,
    under - 0.04,
    0.012,
  );
  // One raised bottom shelf. The hall side has its middle shelf a notch lower.
  board(0, 0.109, -0.006, 2 * side - leg, 0.022, 2 * face - 0.036);
  for (const [u, y] of [
    [-1, 0.365],
    [1, 0.39],
  ])
    board((u * side) / 2, y - 0.011, -0.009, bay, 0.022, 2 * face - 0.042);
  block(x, z, width / sx, depth / sz);
}
// Left bay. Game console with two controllers, dark cases and a boxed set.
b(media, -0.215, 0.397, 0.02, 0.295, 0.064, 0.23, white, 0.006);
b(media, -0.255, 0.389, 0.1355, 0.17, 0.004, 0.002, black);
cyl(media, -0.085, 0.4, 0.135, 0.006, 0.002, dark).rotation.x = R;
for (const u of [-0.285, -0.145]) {
  const pad = group(media, u, 0.429, 0.045);
  oval(pad, 0, 0.022, 0, 0.056, 0.022, 0.032, white);
  for (const s of [-1, 1]) {
    oval(pad, s * 0.05, 0.016, 0.03, 0.019, 0.018, 0.046, white).rotation.y =
      s * 0.3;
    cyl(pad, s * 0.026, 0.042, 0.002, 0.007, 0.012, dark);
  }
}
b(media, -0.47, 0.42, -0.03, 0.14, 0.11, 0.2, black, 0.012);
b(media, -0.585, 0.41, 0.02, 0.018, 0.09, 0.13, "#2a8fc4", 0.004);
b(media, -0.15, 0.205, -0.02, 0.2, 0.17, 0.21, wall);
b(media, -0.15, 0.305, -0.02, 0.206, 0.03, 0.216, "#b3203c");
// A book lying flat, with its pages toward the room and the spine on the left.
function volume(x, y, z, w, h, d, cover, yaw = 0) {
  const a = group(media, x, y, z, yaw);
  b(a, 0.002, h / 2, -0.002, w - 0.006, h - 0.006, d - 0.006, white);
  for (const v of [0.0015, h - 0.0015]) b(a, 0, v, 0, w, 0.003, d, cover);
  b(a, 0.0015 - w / 2, h / 2, 0, 0.003, h, d, cover);
}
// Right bay. Parts bag, zipped case and books, with a power strip below.
b(media, 0.09, 0.425, 0.07, 0.1, 0.07, 0.11, "#9ea5aa", 0.028).rotation.y = 0.3;
b(media, 0.105, 0.452, 0.08, 0.055, 0.04, 0.07, "#5f8fc0", 0.018).rotation.y =
  -0.2;
b(media, 0.255, 0.4125, 0.02, 0.195, 0.045, 0.22, "#77767a", 0.02);
b(media, 0.255, 0.4525, 0.02, 0.193, 0.041, 0.218, "#85848a", 0.02);
volume(0.55, 0.39, 0.015, 0.22, 0.036, 0.25, "#5b2f25");
b(media, 0.535, 0.447, 0.02, 0.075, 0.042, 0.2, white);
b(media, 0.6145, 0.447, 0.02, 0.084, 0.042, 0.2, "#3a78b5");
b(media, 0.35, 0.2, -0.1, 0.175, 0.16, 0.05, "#6b6a6e");
b(media, 0.35, 0.29, -0.1, 0.175, 0.02, 0.05, "#a39c8d");
["#28483d", black, wall, black, "#3b2b2b", dark, "#d2703a", white].forEach(
  (c, i) => {
    const h = 0.2 - 0.013 * ((i * 3) % 4);
    b(media, 0.462 + i * 0.026, 0.12 + h / 2, -0.128, 0.0235, h, 0.1, c);
  },
);
volume(0.5, 0.12, 0.045, 0.17, 0.018, 0.21, "#3f6f58", -0.25);
{
  const strip = group(media, 0.49, 0.1515, 0.075, 0.12);
  b(strip, 0, 0, 0, 0.25, 0.027, 0.046, white, 0.008);
  for (let i = 0; i < 6; i++)
    b(strip, -0.1 + i * 0.03, 0.0135, 0, 0.013, 0.002, 0.018, "#6d6963");
  b(strip, 0.095, 0.0135, 0, 0.022, 0.003, 0.016, black);
  const cord = new T.CatmullRomCurve3(
    [
      [0.123, 0, 0],
      [0.155, 0.02, -0.01],
      [0.14, 0.06, -0.05],
      [0.07, 0.045, -0.075],
      [0.02, 0.012, -0.05],
    ].map((v) => new T.Vector3(...v)),
  );
  obj(strip, new T.TubeGeometry(cord, 24, 0.004, 8), white, 0, 0, 0);
}
// On top, a small computer, a streaming box, post, earbuds, phone and glasses.
b(media, -0.6, 0.591, 0.07, 0.05, 0.002, 0.085, "#cdbb9c").rotation.y = 0.7;
b(media, -0.49, 0.599, 0.03, 0.066, 0.018, 0.092, "#b8283a", 0.003);
b(media, -0.49, 0.612, 0.029, 0.067, 0.012, 0.092, white, 0.004);
b(media, -0.39, 0.6075, 0.03, 0.1, 0.035, 0.1, black, 0.012);
{
  const post = group(media, 0.31, 0.591, 0.118, 0.42);
  b(post, 0, 0, 0, 0.15, 0.002, 0.1, white);
  b(post, -0.04, 0.0015, 0.012, 0.066, 0.001, 0.07, "#2f57a0");
  b(post, -0.038, 0.0025, 0.016, 0.054, 0.001, 0.046, white);
}
oval(media, 0.43, 0.602, 0.05, 0.032, 0.013, 0.025, white);
b(media, 0.495, 0.5945, 0.118, 0.075, 0.009, 0.11, wall, 0.004).rotation.y =
  -0.4;
b(media, 0.495, 0.6, 0.118, 0.066, 0.003, 0.1, dark).rotation.y = -0.4;
for (const u of [0.592, 0.648]) {
  oval(media, u, 0.611, 0.1, 0.025, 0.021, 0.005, black);
  line(media, [u, 0.612, 0.098], [u * 1.02, 0.595, -0.03], 0.003, black);
}
line(media, [0.612, 0.615, 0.1], [0.628, 0.615, 0.1], 0.003, black);
for (const v of [0.02, 0.062])
  line(media, [0.53, 0.596, v], [0.67, 0.596, 0.05 - v], 0.006, "#dd6a25");
// Sloping metal foot of the TV.
b(media, 0, 0.622, 0.0375, 0.43, 0.006, 0.11, "#737378").rotation.x = 0.6;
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
b(front, 0.114, 0.6375, 0.221, 0.152, 0.095, 0.042, black);
b(front, 0.887, 1.075, 0.092, 0.274, 0.97, 0.165, "#af8b5a");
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
// Clothes shaped by npm run drape, in metres along the wall. Their textures have
// a column each for the body, the two sleeves and the hood or collar. The body
// runs from the hem up, the sleeves from the shoulder down.
function fabric(color, roughness, draw) {
  const map = texture(
    (g, w, h) => {
      g.fillStyle = color;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 60000; i++) {
        g.fillStyle = i % 2 ? "#ffffff0c" : "#00000018";
        g.fillRect(Math.random() * w, Math.random() * h, 1, 3);
      }
      for (let part = 0; part < 4; part++) {
        const seam = (v, size, c = "#0000006b") => {
          g.fillStyle = c;
          g.fillRect((part * w) / 4, (1 - v) * h - size / 2, w / 4, size);
        };
        draw(g, part, seam, (part * w) / 4, w / 4, h);
      }
    },
    2048,
    1024,
  );
  return new T.MeshStandardMaterial({ map, roughness, side: T.DoubleSide });
}
// Knitted bands at the hem and cuffs.
function ribs(g, x, y, w, h) {
  for (let i = 0; i < w; i += 6) {
    g.fillStyle = "#00000040";
    g.fillRect(x + i, y, 2, h);
    g.fillStyle = "#ffffff12";
    g.fillRect(x + i + 3, y, 2, h);
  }
}
const fleece = fabric("#54353e", 1, (g, part, seam, x, w, h) => {
    if (part === 0) {
      ribs(g, x, h * 0.91, w, h * 0.09);
      seam(0.09, 4);
      seam(0.985, 4);
    } else if (part < 3) {
      ribs(g, x, 0, w, h * 0.1);
      seam(0.9, 4);
      seam(0.02, 4);
    } else {
      seam(0.07, 3);
    }
  }),
  channels = [12, 11, 11],
  nylon = fabric("#29272a", 0.5, (g, part, seam, x, w, h) => {
    for (let i = 1; i < channels[part]; i++) {
      const y = 1 - i / channels[part];
      seam(y, 4, "#00000080");
      // Puckers where the stitches gather the cloth.
      for (let k = 0; k < 90; k++) {
        g.fillStyle = k % 2 ? "#0000002c" : "#ffffff07";
        const size = 6 + Math.random() * 22;
        g.fillRect(
          x + Math.random() * w,
          (1 - y) * h - size * Math.random(),
          2,
          size,
        );
      }
    }
  }),
  softshell = fabric("#37353a", 0.9, (g, part, seam) => {
    seam(part ? 0.95 : 0.04, 3);
  });
glossy.push(nylon);
const clothes = group(front, 0, 0, 0);
clothes.name = "clothes";
clothes.scale.set(1 / sx, 1, 1 / sz);
obj(clothes, cloth(shape_hoodie), fleece, 0, 0, 0);
obj(clothes, cloth(shape_shell), softshell, 0, 0, 0);
// Down fills each channel between two rows of stitches.
obj(
  clothes,
  cloth(shape_puffer, (part, u, v) =>
    part === 3
      ? 0
      : 0.0055 * Math.sqrt(Math.abs(Math.sin(v * pi * channels[part]))),
  ),
  nylon,
  0,
  0,
  0,
);
oval(front, 1.394, 1.344, 0.178, 0.115, 0.112, 0.099, "#be182b");
oval(front, 1.394, 1.258, 0.245, 0.109, 0.022, 0.108, "#a5182b").rotation.x =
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
block(-1.585, 1.972, 1.17, 0.456);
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
// Scratching post. A square column in ribbed sisal carpet, clawed to fluff halfway
// up, between a collar on the base and a cap. Shaped after reference 2332.
{
  const { x, z, height, base, collar, column, cap } = scratchingPost,
    post = group(scene, x, 0, z),
    slab = 0.016,
    ply = 0.0265,
    top = height - ply,
    tall = top - slab,
    fluff = 0.44,
    fibreboard = grain("#9a6f49", 1),
    seam = "#6b442a";
  post.scale.set(1 / sx, 1, 1 / sz);
  b(post, 0, slab / 2, 0, base, slab, base, fibreboard, 0.002);
  // The collar and cap are each two layers with a dark line between them.
  for (const [y, w] of [
    [slab, collar],
    [top, cap],
  ]) {
    b(post, 0, y + ply / 2, 0, w - 0.001, ply - 0.002, w - 0.001, seam);
    for (const v of [0.24, 0.76])
      b(post, 0, y + ply * v, 0, w, ply * 0.48, w, fibreboard);
  }
  tile(
    post,
    0,
    slab + ply + 0.0006,
    0,
    column + 0.004,
    column + 0.004,
    seam,
    -R,
  );
  // Screw holes and a scar where something was once fixed to the cap.
  const holes = texture(
    (g, w, h) => {
      g.fillStyle = "#a8835f";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = i % 2 ? "#ffe2b41c" : "#4a240c1c";
        g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      g.fillStyle = "#3a1f10";
      for (const [u, v, r] of [
        [0.54, 0.31, 3.5],
        [0.53, 0.76, 4],
        [0.39, 0.54, 4],
      ]) {
        g.beginPath();
        g.arc(u * w, v * h, r, 0, 2 * pi);
        g.fill();
      }
      g.strokeStyle = "#5d341d";
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0.48 * w, 0.52 * h, 12, 2.4, 6.6);
      g.stroke();
    },
    256,
    256,
  );
  tile(
    post,
    0,
    height + 0.0006,
    0,
    cap - 0.001,
    cap - 0.001,
    new T.MeshStandardMaterial({ map: holes, roughness: 0.8 }),
    -R,
  );
  // The carpet unrolled, two pixels to the millimetre. The sides run -Z, -X, +Z, +X.
  const straw = ["#eadcc4", "#d3bd9c", "#bda282", "#a0845f", "#dfcdb0"];
  const sisal = texture(
    (g, w, h) => {
      const side = w / 4,
        ribs = 88,
        pitch = w / ribs,
        worn = (top - fluff) * 2000;
      g.fillStyle = "#d3bd9e";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < ribs; i++) {
        g.fillStyle = "#7d644a78";
        g.fillRect(i * pitch, 0, 3, h);
        g.fillStyle = "#a88c6c78";
        g.fillRect(i * pitch + 3, 0, 2, h);
        g.fillStyle = "#f0e4ce78";
        g.fillRect(i * pitch + 6, 0, 4, h);
        for (let y = (i % 2) * 3; y < h; y += 6) {
          g.fillStyle = Math.random() < 0.5 ? "#6f553830" : "#8f714c50";
          g.fillRect(i * pitch + 3, y + Math.random() * 2, pitch - 3, 2);
        }
      }
      // Uneven colour from handling.
      for (let i = 0; i < 260; i++) {
        g.fillStyle = i % 2 ? "#fff0d00c" : "#6b482a14";
        g.beginPath();
        g.ellipse(
          Math.random() * w,
          Math.random() * h,
          20 + Math.random() * 60,
          40 + Math.random() * 130,
          0,
          0,
          2 * pi,
        );
        g.fill();
      }
      // The carpet joins down the middle of two sides and is pulled pale at the corners.
      for (const x of [1.54, 3.5]) {
        g.fillStyle = "#5a4330b0";
        g.fillRect(x * side - 2, 0, 3, h);
        g.fillStyle = "#f3e6cda0";
        g.fillRect(x * side + 2, 0, 6, h);
      }
      for (let i = 0; i < 5; i++) {
        g.fillStyle = "#f7ecd690";
        g.fillRect(i * side - 3, 0, 6, h);
      }
      const hair = (x, y, length, lean, color, width) => {
        g.strokeStyle = color;
        g.lineWidth = width;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(
          x + lean * 0.2,
          y + length * 0.6,
          x + lean,
          y + length,
        );
        g.stroke();
      };
      // Matted fluff hides the ribs in uneven patches, heaviest toward the wall.
      const bell = () =>
          (Math.random() + Math.random() + Math.random()) / 1.5 - 1,
        clawed = (x) =>
          worn +
          45 * Math.sin(x / 47) +
          35 * Math.sin(x / 19 + 2) +
          330 * bell();
      for (let i = 0; i < 9000; i++) {
        const s = i % 9 < 4 ? 1 + Math.random() * 2 : Math.random() * 4,
          x = s * side,
          y = clawed(x);
        g.fillStyle = ["#b0906c", "#c9b190", "#9a7a57"][i % 3] + "20";
        g.beginPath();
        g.ellipse(
          x,
          y,
          5 + Math.random() * 12,
          6 + Math.random() * 22,
          Math.random() - 0.5,
          0,
          2 * pi,
        );
        g.fill();
      }
      for (let i = 0; i < 9000; i++) {
        const s = i % 9 < 4 ? 1 + Math.random() * 2 : Math.random() * 4,
          x = s * side,
          y = clawed(x),
          swirl = Math.sin(x / 31 + y / 53);
        hair(
          x,
          y,
          6 + Math.random() * 26,
          swirl * 16 + (Math.random() - 0.5) * 22,
          straw[i % 5] + "58",
          1 + Math.random(),
        );
      }
      // Claw marks lower down, darkest by the corner that faces the room.
      for (let i = 0; i < 90; i++)
        hair(
          side * (i % 3 ? 1 + bell() * 0.3 : Math.random() * 4),
          h - 460 + bell() * 260,
          14 + Math.random() * 60,
          (Math.random() - 0.5) * 12,
          "#5a3d2578",
          1 + Math.random() * 3,
        );
    },
    1152,
    Math.round(tall * 2000),
  );
  // Swelling in metres, by height and by distance around in sides.
  const swell = (u, y) =>
    0.0075 *
    Math.exp(-(((y - fluff + 0.02 * Math.sin(u * 2.3)) / 0.085) ** 2)) *
    (0.75 + 0.45 * Math.cos(((u - 2.5) * pi) / 2) + 0.2 * Math.sin(y * 70 + u));
  const steps = 8,
    rows = 40,
    across = 4 * steps + 1,
    round = 0.002,
    position = [],
    uv = [],
    index = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i < across; i++) {
      const u = i / steps,
        s = Math.floor(u) % 4,
        t = (u % 1) - 0.5,
        y = slab + (tall * j) / rows,
        half = column / 2 - (t === -0.5 ? round : 0) + swell(u % 4, y),
        c = [0, -1, 0, 1][s],
        d = [-1, 0, 1, 0][s];
      // Outward is [c, d] and the way around is [d, -c].
      const along = t === -0.5 ? -half : 2 * t * half;
      position.push(c * half + d * along, y, d * half - c * along);
      uv.push(u / 4, j / rows);
      if (j < rows && i < across - 1) {
        const k = j * across + i;
        index.push(k, k + 1, k + across + 1, k, k + across + 1, k + across);
      }
    }
  const carpet = new T.BufferGeometry();
  carpet.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  carpet.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  carpet.setIndex(index);
  carpet.computeVertexNormals();
  obj(
    post,
    carpet,
    new T.MeshStandardMaterial({ map: sisal, roughness: 1 }),
    0,
    0,
    0,
  );
  // Loose fibres stand out from the clawed corners.
  const loose = new T.MeshStandardMaterial({
    color: "#dccdb4",
    roughness: 1,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    map: texture(
      (g, w, h) => {
        g.fillStyle = "#ffffff03";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 190; i++) {
          const y = h * (0.06 + 0.8 * Math.random()),
            reach =
              w * Math.sin((pi * y) / h) * (0.2 + 0.75 * Math.random() ** 2);
          g.strokeStyle = straw[i % 5];
          g.lineWidth = 1 + Math.random() * 1.5;
          g.beginPath();
          g.moveTo(0, y);
          g.bezierCurveTo(
            reach,
            y - 24 + Math.random() * 40,
            reach * 1.1,
            y - 10 + Math.random() * 50,
            reach * Math.random() * 0.8,
            y + 10 + Math.random() * 50,
          );
          g.stroke();
        }
      },
      128,
      512,
    ),
  });
  for (const [u, v, w, h] of [
    [-1, 1, 0.022, 0.15],
    [1, 1, 0.025, 0.15],
    [1, -1, 0.015, 0.12],
  ]) {
    const a = group(
      post,
      (u * column) / 2,
      fluff,
      (v * column) / 2,
      Math.atan2(-v, u),
    );
    tile(a, w / 2, 0, 0, w, h, loose);
  }
  block(x, z, base / sx, base / sz);
}
// Floor register and a black cat at the hall.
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
