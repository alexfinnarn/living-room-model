// The lawn, fields, barn and sky. Only the lawn's colour comes from a photo. The
// barn's place was worked out from two photos, and the trees are stand-ins.
import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ground, length, width } from "./dimensions.js";
import { add, box } from "./today.js";

const L = length / 2,
  W = width / 2,
  lawn = -0.11;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  ease = (t) => t * t * (3 - 2 * t);
export function random(seed) {
  let n = seed;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}
// Distance outside the container's footprint.
const away = (x, z) =>
  Math.hypot(Math.max(0, Math.abs(x) - L), Math.max(0, Math.abs(z) - W));
export function groundAt(x, z) {
  const u = clamp(x / L, -1, 1),
    v = clamp(z / W, -1, 1);
  let near = 0;
  for (const [cx, cz, y] of ground)
    near += (y * (1 + cx * u) * (1 + cz * v)) / 4;
  return near + (lawn - near) * ease(clamp(away(x, z) / 5, 0, 1));
}
const edge = -5.2; // where the lawn meets the ploughed field

function noise3(seed) {
  const r = random(seed),
    table = Array.from({ length: 4096 }, r),
    at = (x, y, z) => table[((x & 15) << 8) | ((y & 15) << 4) | (z & 15)];
  return (x, y, z) => {
    const [i, j, k] = [x, y, z].map(Math.floor),
      [u, v, w] = [x - i, y - j, z - k].map(ease),
      mix = (a, b, t) => a + (b - a) * t,
      row = (b, c) => mix(at(i, b, c), at(i + 1, b, c), u);
    return mix(
      mix(row(j, k), row(j + 1, k), v),
      mix(row(j, k + 1), row(j + 1, k + 1), v),
      w,
    );
  };
}

export const sun = {
  // guess: low winter sun from the window side, toward the cargo doors, as the
  // patches of light inside suggest.
  sunny: new T.Vector3(0.55, 0.52, -0.66).normalize(),
  cloudy: new T.Vector3(0.25, 0.94, 0.25).normalize(),
};
export function skyPicture(kind) {
  const w = 768,
    h = 384,
    data = new Uint8Array(w * h * 4),
    noise = noise3(kind === "sunny" ? 5 : 11),
    mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
    clear = kind === "sunny";
  const high = clear ? [74, 122, 184] : [186, 191, 201],
    low = clear ? [186, 207, 226] : [226, 224, 222],
    cloud = clear ? [246, 247, 249] : [142, 148, 160],
    earth = [124, 120, 110];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const phi = (i / w) * 2 * Math.PI,
        up = Math.sin(((j + 0.5) / h - 0.5) * Math.PI),
        flat = Math.sqrt(1 - up * up),
        // Clouds lie on a layer overhead, so they bunch up near the horizon.
        k = 1 / (Math.max(0, up) + 0.16),
        [x, z] = [Math.cos(phi) * flat * k, Math.sin(phi) * flat * k];
      let n = 0;
      for (let o = 0, f = 0.9, a = 0.5; o < 5; o++, f *= 2.1, a /= 2)
        n += a * noise(x * f + 40, 3.7 * o, z * f + 40);
      const cover =
        ease(clamp(clear ? (n - 0.52) * 5 : (n - 0.3) * 2.6, 0, 1)) *
        clamp(up * 9, 0, 1);
      const color =
        up < 0
          ? earth
          : mix(
              mix(low, high, Math.pow(up, 0.55)),
              cloud,
              cover * (clear ? 0.9 : 0.75),
            );
      data.set([...color, 255], 4 * (j * w + i));
    }
  const map = new T.DataTexture(data, w, h);
  map.colorSpace = T.SRGBColorSpace;
  map.mapping = T.EquirectangularReflectionMapping;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.wrapS = T.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}

function tree(seed, tall) {
  const r = random(seed),
    parts = [],
    up = new T.Vector3(0, 1, 0);
  const grow = (from, way, long, thick, level) => {
    const to = from.clone().addScaledVector(way, long),
      limb = new T.CylinderGeometry(
        thick * 0.66,
        thick,
        long,
        level < 2 ? 7 : 3,
        1,
        true,
      );
    limb.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, way));
    limb.translate(...from.clone().add(to).multiplyScalar(0.5));
    parts.push(limb);
    if (level === 5) return;
    const forks = level < 1 ? 4 : level < 4 ? 3 : 2;
    for (let i = 0; i < forks; i++) {
      const side = new T.Vector3(r() - 0.5, r() * 0.35, r() - 0.5).normalize();
      grow(
        to,
        way
          .clone()
          .addScaledVector(side, 0.55 + r() * 0.45)
          .normalize(),
        long * (0.68 + r() * 0.22),
        thick * 0.6,
        level + 1,
      );
    }
  };
  grow(new T.Vector3(), up.clone(), tall * 0.2, tall * 0.02, 0);
  return mergeGeometries(parts);
}

export function buildSite(pictures) {
  const site = new T.Group(),
    r = random(7);
  site.name = "site";
  const grass = pictures.grass;
  grass.wrapS = grass.wrapT = T.RepeatWrapping;

  // Near the container the ground follows its corners, with bare soil beside it.
  const near = new T.PlaneGeometry(36, 24, 144, 96).rotateX(-Math.PI / 2),
    p = near.getAttribute("position"),
    uv = near.getAttribute("uv"),
    colors = [],
    lawnColor = new T.Color(0xffffff),
    soil = new T.Color(0xb08a66);
  const patch = noise3(3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i) + 4,
      d = away(x, z) + (patch(x * 1.3 + 50, 0, z * 1.3 + 50) - 0.5) * 0.7;
    p.setXYZ(i, x, groundAt(x, z), z);
    uv.setXY(i, x / 1.5, z / 1.5);
    const shade = 0.85 + 0.3 * patch(x * 0.3 + 50, 5, z * 0.3 + 50);
    lawnColor.setRGB(shade * 1.5, shade * 1.3, shade * 0.95);
    colors.push(
      ...lawnColor
        .clone()
        .lerp(soil, ease(clamp(1.35 - d, 0, 1)))
        .toArray(),
    );
  }
  near.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  near.computeVertexNormals();
  const turf = new T.MeshStandardMaterial({
    map: grass,
    vertexColors: true,
    roughness: 1,
  });
  add(site, near, turf, "lawn").castShadow = false;
  // Farther out the lawn is flat, and the field starts beyond the window side.
  const strip = (x0, x1, z0, z1, y, material, scale, name) => {
    const plane = new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2);
    plane.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const at = plane.getAttribute("position"),
      to = plane.getAttribute("uv");
    for (let i = 0; i < at.count; i++)
      to.setXY(i, at.getX(i) / scale, at.getZ(i) / scale);
    add(site, plane, material, name).castShadow = false;
  };
  const far = new T.MeshStandardMaterial({ map: grass, roughness: 1 });
  far.color.setRGB(1.5, 1.3, 0.95);
  for (const [x0, x1, z0, z1] of [
    [-400, 400, 16, 400],
    [-400, -18, edge, 16],
    [18, 400, edge, 16],
  ])
    strip(x0, x1, z0, z1, lawn, far, 1.5, "far lawn");
  const stripes = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) {
    const v =
      0.72 + 0.16 * Math.sin(((i >> 6) / 64) * 2 * Math.PI * 4) + 0.2 * r();
    stripes.set([118 * v, 98 * v, 80 * v, 255], 4 * i);
  }
  const rows = new T.DataTexture(stripes, 64, 64);
  rows.wrapS = rows.wrapT = T.RepeatWrapping;
  rows.colorSpace = T.SRGBColorSpace;
  rows.magFilter = T.LinearFilter;
  rows.minFilter = T.LinearMipmapLinearFilter;
  rows.generateMipmaps = true;
  rows.anisotropy = 8;
  rows.needsUpdate = true;
  strip(
    -400,
    400,
    -400,
    edge,
    lawn + 0.02,
    new T.MeshStandardMaterial({ map: rows, roughness: 1 }),
    3,
    "field",
  );

  // Short tufts close by, in patches so that those out of view are skipped.
  const blades = [];
  for (let i = 0; i < 7; i++) {
    const a = r() * 6.28,
      lean = 0.03 + r() * 0.05,
      tall = 0.05 + r() * 0.07,
      w = 0.0035,
      [x, z] = [(r() - 0.5) * 0.08, (r() - 0.5) * 0.08],
      [c, s] = [Math.cos(a), Math.sin(a)];
    const blade = new T.BufferGeometry();
    blade.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [
          x - s * w,
          0,
          z + c * w,
          x + s * w,
          0,
          z - c * w,
          x + c * lean,
          tall,
          z + s * lean,
        ],
        3,
      ),
    );
    blade.setAttribute(
      "normal",
      new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3),
    );
    blades.push(blade);
  }
  const tuft = mergeGeometries(blades),
    green = new T.MeshStandardMaterial({
      color: 0x66703f,
      roughness: 1,
      side: T.DoubleSide,
    }),
    at = new T.Object3D(),
    tint = new T.Color();
  for (let px = -10; px < 10; px += 4)
    for (let pz = -5; pz < 7; pz += 4) {
      const spots = [];
      for (let i = 0; i < 620; i++) {
        const x = px + r() * 4,
          z = pz + r() * 4;
        if (away(x, z) > 0.55 + 0.7 * r()) spots.push([x, z]);
      }
      if (!spots.length) continue;
      const mesh = new T.InstancedMesh(tuft, green, spots.length);
      spots.forEach(([x, z], i) => {
        at.position.set(x, groundAt(x, z) - 0.005, z);
        at.rotation.y = r() * 6.28;
        at.scale.setScalar(0.6 + r() * 0.7);
        at.updateMatrix();
        mesh.setMatrixAt(i, at.matrix);
        mesh.setColorAt(
          i,
          tint.setHSL(0.2 - 0.07 * r() * r(), 0.3, 0.75 + 0.2 * r()),
        );
      });
      mesh.name = "grass";
      mesh.receiveShadow = true;
      site.add(mesh);
    }

  // Blocks under the corners.
  const block = new T.MeshStandardMaterial({
    color: 0x8d8a84,
    roughness: 0.95,
  });
  for (const [cx, cz, y] of ground.filter(([, , y]) => y < -0.05))
    box(
      site,
      block,
      [0.3, Math.max(0.05, -y), 0.2],
      [cx * (L - 0.1), Math.min(-0.005, y / 2), cz * (W - 0.05)],
      "block",
    );

  // Barn, fuel tank and bare trees.
  const barn = new T.Group();
  barn.name = "barn";
  barn.position.set(0.5, lawn, 23);
  site.add(barn);
  const planks = new T.MeshStandardMaterial({
      color: 0x6a5049,
      roughness: 0.95,
    }),
    tin = new T.MeshStandardMaterial({
      color: 0xa39a90,
      roughness: 0.6,
      metalness: 0.3,
      side: T.DoubleSide,
    }),
    gray = new T.MeshStandardMaterial({ color: 0x7c746d, roughness: 0.95 });
  box(barn, planks, [9, 3, 5], [0, 1.5, 0]);
  for (let x = -4.4; x < 4.5; x += 0.35)
    box(
      barn,
      r() > 0.5 ? gray : planks,
      [0.3 * (0.6 + r() * 0.5), 2.9 - r() * 0.15, 0.04],
      [x, 1.48, -2.52],
    );
  box(
    barn,
    new T.MeshStandardMaterial({ color: 0x1b1714 }),
    [1.1, 2, 0.05],
    [1.4, 1, -2.56],
  );
  for (const s of [-1, 1]) {
    const side = box(barn, tin, [9.5, 0.04, 3.2], [0, 3.75, s * 1.35]);
    side.rotation.x = s * 0.5;
  }
  const gable = new T.Shape([
    new T.Vector2(-2.5, 3),
    new T.Vector2(2.5, 3),
    new T.Vector2(0, 4.4),
  ]);
  for (const s of [-1, 1]) {
    const end = new T.ShapeGeometry(gable).rotateY((s * Math.PI) / 2);
    end.translate(s * 4.5, 0, 0);
    add(barn, end, planks);
  }
  const tank = add(
    barn,
    new T.CylinderGeometry(0.5, 0.5, 1.5, 20).rotateZ(Math.PI / 2),
    tin,
    "fuel tank",
  );
  tank.position.set(-3.4, 1.75, -4);
  for (const [x, z] of [
    [-4, -4.3],
    [-2.8, -4.3],
    [-4, -3.7],
    [-2.8, -3.7],
  ])
    box(barn, gray, [0.05, 1.3, 0.05], [x, 0.65, z]);
  const bark = new T.MeshStandardMaterial({ color: 0x57504a, roughness: 1 });
  [
    [34, 12, 15, 3],
    [41, 20, 12, 8],
    [29, 22, 9, 21],
    [-22, 33, 11, 5],
    [17, 36, 13, 13],
    [-34, 24, 9, 30],
  ].forEach(([x, z, tall, seed]) => {
    const mesh = add(site, tree(seed, tall), bark, "tree");
    mesh.position.set(x, lawn - 0.1, z);
    mesh.castShadow = false;
  });
  // A low line of woods around the horizon.
  const ring = new T.CylinderGeometry(300, 300, 1, 900, 1, true),
    rp = ring.getAttribute("position");
  for (let i = 0; i < rp.count; i++) {
    const a = Math.atan2(rp.getZ(i), rp.getX(i)),
      h =
        9 * patch(Math.cos(a) * 4 + 50, 9, Math.sin(a) * 4 + 50) -
        1.5 +
        2.2 * patch(Math.cos(a) * 90 + 99, 2, Math.sin(a) * 90 + 99);
    rp.setY(i, rp.getY(i) > 0 ? h : -2);
  }
  ring.computeVertexNormals();
  add(
    site,
    ring,
    new T.MeshBasicMaterial({ color: 0x625c58, side: T.BackSide }),
    "woods",
  ).castShadow = false;
  return site;
}
