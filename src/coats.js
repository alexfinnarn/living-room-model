// Hats, caps, helmet and hoodie on the coat stand. Shapes are in metres. A hat
// has its opening at zero height, its crown along Y and its front along Z.
// Procedural canvas textures live in ./scene/coat-textures.js.
import * as T from "three/webgpu";
import { pegs } from "./coatstand.js";
import cloth from "./hoodie.json";
import {
  fabric,
  drawCap,
  drawBill,
  caps,
  drawHoodie,
  drawHelmet,
  drawSunHat,
  drawAlpineHat,
  drawAlpineBand,
  drawBarredFeather,
  drawTuft,
} from "./scene/coat-textures.js";

const { sin, cos, abs, hypot, max, min, sqrt, PI: pi } = Math;
const smooth = (a, b, v) => {
  const t = max(0, min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// A grid of points, or several joined into one shape. Each gives point(u, v) and
// where that point lies in the light map before bending, as flat(u, v). Without
// flat pieces the light map would show a jagged edge wherever a crown turns.
function sheets(...list) {
  const position = [],
    uv = [],
    flat = [],
    index = [],
    seams = [];
  list.forEach((s, n) => {
    const first = position.length / 3,
      row = s.across + 1;
    for (let j = 0; j <= s.along; j++)
      for (let i = 0; i <= s.across; i++) {
        const u = i / s.across,
          v = j / s.along,
          [x, y] = s.flat(u, v);
        position.push(...s.point(u, v));
        uv.push(...(s.uv?.(u, v) ?? [u, v]));
        flat.push(x + n, y, 0);
      }
    for (let j = 0; j < s.along; j++)
      for (let i = 0; i < s.across; i++) {
        const a = first + j * row + i,
          c = a + row;
        if (s.back) index.push(a, c, a + 1, a + 1, c, c + 1);
        else index.push(a, a + 1, c, a + 1, c + 1, c);
      }
    if (s.round)
      for (let j = 0; j <= s.along; j++)
        seams.push([first + j * row, first + j * row + s.across]);
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  // Join the shading where a round sheet meets itself.
  const normal = g.getAttribute("normal"),
    a = new T.Vector3(),
    c = new T.Vector3();
  for (const [i, k] of seams) {
    a.fromBufferAttribute(normal, i).add(c.fromBufferAttribute(normal, k));
    a.normalize();
    normal.setXYZ(i, a.x, a.y, a.z);
    normal.setXYZ(k, a.x, a.y, a.z);
  }
  g.userData.flat = flat;
  return g;
}

// A crown opened out from the back into a fan.
const fan = (reach) => (u, v) => {
  const a = (u - 0.5) * 3.8,
    r = 0.02 + (1 - v) * reach;
  return [r * sin(a), r * cos(a)];
};
// Inside and outside share an image, with the outside in its upper half.
const upper = (u, v) => [u, 0.5 + v / 2],
  lower = (u, v) => [u, v / 2];
const angle = (u) => (u - 0.5) * 2 * pi;

// Baseball cap, about 170 mm wide and 200 mm long, with a gap above the strap.
const gap = (a) => {
  const t = (pi - abs(a)) / 0.42;
  return t < 1 ? 0.046 * (1 - t * t) ** 0.7 : 0;
};
function crownPoint(a, v, inset) {
  const height = 0.125 - inset,
    low = gap(a),
    y = low + (height - low) * sin((v * pi) / 2),
    r = (1 - min(1, y / height) ** 2.15) ** (1 / 2.1);
  return [
    (0.084 - inset) * r * sin(a),
    y,
    (0.1 - inset) * r * cos(a) + 0.012 * (y / height) * (1 - r),
  ];
}
// Columns crowd together at the back, where the gap curves tightly. The two
// sides meet along the rim.
const dense = (u) => u + (0.6 * sin(angle(u))) / (2 * pi);
const crown = (inset, back) => ({
  across: 60,
  along: 14,
  round: true,
  back,
  point: (u, v) => crownPoint(angle(dense(u)), v, inset * smooth(0, 0.06, v)),
  uv: (u, v) => (back ? lower : upper)(dense(u), v),
  flat: (u, v) => fan(0.19)(dense(u), v),
});
const capShape = sheets(crown(0, false), crown(0.0025, true));
const strapSide = (out, back) => ({
  across: 10,
  along: 4,
  back,
  point: (u, v) => {
    const a = pi + (u - 0.5) * 0.86,
      s = out * min(1, 4 * v * (1 - v) + 0.25 * (v % 1 > 0));
    return [(0.0838 + s) * sin(a), 0.018 * v, (0.0998 + s) * cos(a)];
  },
  flat: (u, v) => [u * 0.09, v * 0.018],
});
const strapShape = sheets(strapSide(0.0012, false), strapSide(-0.0012, true));
// The bill narrows to nothing at its edges so that both sides meet.
const billSide = (side) => ({
  across: 24,
  along: 8,
  back: side > 0,
  point: (u, v) => {
    const s = (u - 0.5) * 2,
      a = s * 1.22,
      x = 0.084 * sin(a) * (1 + 0.05 * sin(v * pi)),
      reach = 0.074 * (1 - abs(s) ** 2.6) ** 0.6,
      // Tucked into the edge of the crown so that no light shows between them.
      tuck = 0.0015 * (1 - smooth(0, 0.1, v));
    return [
      x,
      tuck +
        side * 0.0018 * sqrt(1 - v ** 6) * smooth(0, 0.1, v) -
        (0.012 * v + 0.03 * (x / 0.084) ** 2 * smooth(0, 0.7, v)) *
          (reach / 0.074),
      0.1 * cos(a) - tuck + reach * v,
    ];
  },
  uv: (u, v) => [u, side > 0 ? 0.5 + v / 2 : v / 2],
  flat: (u, v) => [u * 0.18, v * 0.074],
});
const billShape = sheets(billSide(1), billSide(-1));

// Tyrolean hat. A creased crown runs into a brim that rises at the sides.
const alpineSide = (inset, back) => ({
  across: 56,
  along: 26,
  round: true,
  back,
  point: (u, v) => {
    const a = angle(u);
    let r, y;
    if (v < 0.4) {
      const t = v / 0.4;
      r = 1.62 - 0.62 * t;
      y = 0.02 * (1 - t) ** 1.6 * (0.5 - 0.7 * cos(2 * a)) + 0.004 * t;
    } else {
      const t = (v - 0.4) / 0.6,
        e = sin((min(1, t / 0.86) * pi) / 2);
      r = 1 - 0.36 * e - 0.56 * (1 - sqrt(1 - min(1, t / 0.86) ** 3));
      if (t > 0.86) r *= (1 - t) / 0.14;
      y = 0.004 + 0.118 * e;
    }
    const x = 0.079 * r * sin(a),
      z = 0.098 * r * cos(a),
      high = smooth(0.05, 0.12, y);
    // The top is pressed down along the middle, pinched at the front and lower
    // at the back.
    y -= 0.008 * high * Math.exp(-((x / 0.017) ** 2)) * (1 + 0.5 * (z / 0.05));
    y -= 0.016 * high * smooth(0.02, -0.07, z);
    return [
      x * (1 - 0.22 * high * smooth(0, 0.06, z)),
      y - (v < 0.4 ? inset * smooth(0, 0.08, v) : inset),
      z,
    ].map((q, k) => (k !== 1 && v >= 0.4 ? q * (1 - inset / 0.08) : q));
  },
  uv: back ? lower : upper,
  flat: (u, v) => {
    const c = (u - 0.5) * 5,
      r = 0.02 + (1 - v) * 0.26;
    return [r * sin(c), r * cos(c)];
  },
});
const alpineShape = sheets(alpineSide(0, false), alpineSide(0.0028, true)),
  // Twisted cord around the foot of the crown.
  bandShape = sheets({
    across: 56,
    along: 5,
    round: true,
    point: (u, v) => {
      const a = angle(u),
        out = 0.0012 + 0.004 * sin(v * pi);
      return [
        (0.079 * (1 - 0.14 * v) + out) * sin(a),
        0.003 + 0.026 * v,
        (0.098 * (1 - 0.14 * v) + out) * cos(a),
      ];
    },
    flat: (u, v) => [u * 0.56, v * 0.03],
  });

// A flat feather from its quill along Z, curling down toward the tip.
function feather(length, width, bend, side) {
  return sheets({
    across: 4,
    along: 12,
    point: (u, v) => {
      const w = width * sin(pi * min(1, 0.06 + v * 0.94) ** 0.8) ** 0.7,
        s = (u - 0.5) * 2;
      return [
        s * w + side * v * v,
        0.004 * (1 - s * s) * (1 - v) - bend * v * v,
        length * v,
      ];
    },
    flat: (u, v) => [u * width * 2, v * length],
  });
}

// Short plumes bunched together.
const tuftShape = sheets(
  ...Array.from({ length: 16 }, (_, i) => {
    const turn = i * 2.4,
      rise = 0.5 + 1 * ((i * 0.618) % 1),
      long = 0.056 + 0.024 * ((i * 0.37) % 1);
    return {
      across: 2,
      along: 4,
      point: (u, v) => {
        const w = 0.011 * sin(pi * min(1, 0.12 + v * 0.88)),
          s = (u - 0.5) * 2 * w,
          r = long * v * cos(rise);
        return [
          r * cos(turn) - s * sin(turn),
          long * v * sin(rise) - 0.012 * v * v,
          r * sin(turn) + s * cos(turn),
        ];
      },
      flat: (u, v) => [u * 0.016, v * 0.05],
    };
  }),
);

// Sun hat with a soft crown and a wide stitched brim.
const sunSide = (inset, back) => ({
  across: 56,
  along: 22,
  round: true,
  back,
  point: (u, v) => {
    const a = angle(u);
    let r, y;
    if (v < 0.45) {
      const t = 1 - v / 0.45;
      r = 0.087 + 0.083 * t;
      y = -0.012 * t + 0.009 * t * t * sin(3 * a + 0.6) - inset * (1 - t ** 8);
    } else {
      const t = ((v - 0.45) / 0.55) * (pi / 2);
      r = (0.087 - inset) * cos(t) ** 0.6;
      y = (0.08 - inset) * sin(t) * (1 + 0.05 * sin(2 * a));
    }
    return [r * sin(a), y, r * cos(a)];
  },
  uv: back ? lower : upper,
  flat: (u, v) => {
    const c = (u - 0.5) * 5.4,
      r = 0.02 + (1 - v) * 0.22;
    return [r * sin(c), r * cos(c)];
  },
});
const sunShape = sheets(sunSide(0, false), sunSide(0.0025, true));

// Bicycle helmet. Vents are [x, z, half width, half length, turn] seen from above
// on a circle of radius one, and appear on both sides.
const vents = [
  [0, 0.42, 0.1, 0.25, 0],
  [0, -0.3, 0.1, 0.25, 0],
  [0.34, 0.5, 0.1, 0.24, -0.3],
  [0.36, -0.02, 0.11, 0.23, -0.08],
  [0.32, -0.52, 0.1, 0.2, 0.3],
  [0.68, 0.26, 0.09, 0.22, -0.25],
  [0.67, -0.27, 0.09, 0.2, 0.25],
];
function vent(x, z) {
  let deep = 0;
  for (const [p, q, w, l, turn] of vents) {
    const dx = abs(x) - p,
      dz = z - q,
      s = (dx * cos(turn) - dz * sin(turn)) / w,
      t = (dx * sin(turn) + dz * cos(turn)) / l;
    deep = max(deep, 1 - smooth(0.62, 1.12, hypot(s, t)));
  }
  return deep;
}
const helmetSide = (inset, back) => ({
  across: 104,
  along: back ? 14 : 44,
  round: true,
  back,
  point: (u, v) => {
    const a = angle(u),
      r = 1 - v,
      deep = back ? 0 : 0.011 * vent(r * sin(a), r * cos(a)),
      size = 1 - (inset * smooth(0, 0.12, v) + deep) / 0.1,
      out = sin((r * pi) / 2) ** 0.85 * size;
    return [
      0.09 * out * sin(a),
      0.145 * cos((r * pi) / 2) ** 0.8 * size +
        0.014 * (1 - v) * cos(2 * a) -
        0.006 * back,
      0.132 * out * cos(a) * (1 + 0.05 * cos(a)),
    ];
  },
  uv: (u, v) => {
    const a = angle(u);
    return [
      (back ? 0.75 : 0.25) + 0.245 * (1 - v) * sin(a),
      0.5 + 0.49 * (1 - v) * cos(a),
    ];
  },
  flat: fan(0.2),
});
const helmetShape = sheets(helmetSide(0, false), helmetSide(0.02, true));

function hoodieShape() {
  const g = new T.BufferGeometry(),
    { position, flat, back, index } = cloth,
    count = position.length / 3,
    uv = [],
    laid = [];
  for (let i = 0; i < count; i++) {
    const x = flat[2 * i] / 1e4,
      y = flat[2 * i + 1] / 1e4;
    uv.push(x / 2.2 + (i < back ? 0.25 : 0.75), y / 1.1);
    laid.push(x + (i < back ? 0 : 1.2), y, 0);
  }
  // The panels share their seams, so give each its own points along them.
  const all = position.map((v) => v / 1e4),
    twin = new Map(),
    faces = [...index];
  for (let t = cloth.front; t < faces.length; t += 3) {
    const face = faces.slice(t, t + 3);
    face.forEach((i, k) => {
      if (i >= back) return;
      if (!twin.has(i)) {
        twin.set(i, all.length / 3);
        all.push(...all.slice(3 * i, 3 * i + 3));
        uv.push(uv[2 * i] + 0.5, uv[2 * i + 1]);
        laid.push(laid[3 * i] + 1.2, laid[3 * i + 1], 0);
      }
      faces[t + k] = twin.get(i);
    });
  }
  g.setAttribute("position", new T.Float32BufferAttribute(all, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(faces);
  g.computeVertexNormals();
  const normal = g.getAttribute("normal"),
    a = new T.Vector3(),
    c = new T.Vector3();
  for (const [i, k] of twin) {
    a.fromBufferAttribute(normal, i).add(c.fromBufferAttribute(normal, k));
    a.normalize();
    normal.setXYZ(i, a.x, a.y, a.z);
    normal.setXYZ(k, a.x, a.y, a.z);
  }
  g.userData.flat = laid;
  return g;
}

// Everything on the stand. Obj, oval and texture are the helpers from scene/context.js.
export function hangCoats(stand, { obj, oval, texture }) {
  const place = (geometry, material) => obj(stand, geometry, material, 0, 0, 0);
  // Hang a hat from the inside of its back edge. Around turns its crown away from
  // the post, lean lifts the crown and along is how far out on the peg it rests.
  function hang(peg, around, lean, along, edge) {
    const base = new T.Vector3(...peg.base),
      reach = new T.Vector3(...peg.tip).sub(base),
      out = new T.Vector3(cos(around), 0, sin(around)),
      up = new T.Vector3(0, 1, 0),
      crownward = out
        .clone()
        .multiplyScalar(cos(lean))
        .addScaledVector(up, sin(lean)),
      forward = out
        .clone()
        .multiplyScalar(sin(lean))
        .addScaledVector(up, -cos(lean)),
      across = crownward.clone().cross(forward),
      // Square to the peg, toward its top surface.
      rest = up.clone().projectOnPlane(reach.clone().normalize()).normalize(),
      spot = base.addScaledVector(reach, along).addScaledVector(rest, 0.011),
      hat = new T.Group();
    hat.quaternion.setFromRotationMatrix(
      new T.Matrix4().makeBasis(across, crownward, forward),
    );
    hat.position
      .copy(spot)
      .sub(new T.Vector3(...edge).applyQuaternion(hat.quaternion));
    stand.add(hat);
    return hat;
  }

  let capSeed = 701;
  function cap(name, peg, around, lean, along) {
    const look = caps[name],
      hat = hang(peg, around, lean, along, [0, 0.009, -0.0985]);
    hat.name = name + " cap";
    obj(
      hat,
      capShape,
      fabric(texture(drawCap(look), 1024, 512, capSeed++)),
      0,
      0,
      0,
    );
    obj(
      hat,
      billShape,
      fabric(texture(drawBill(look.bill), 512, 256, capSeed++)),
      0,
      0,
      0,
    );
    obj(hat, strapShape, look.strap, 0, 0, 0);
    oval(hat, 0, 0.1255, 0.012, 0.007, 0.003, 0.007, look.seam);
  }
  cap("green", pegs.green, -0.55, 0.42, 0.62);
  cap("grey", pegs.grey, -2.2, 0.5, 0.72);
  cap("white", pegs.low, -1.3, 0.3, 0.8);
  cap("dark", pegs.helmet, -0.3, 0.5, 0.36);

  const helmet = hang(pegs.helmet, 0.8, 0.14, 0.9, [0, 0.03, -0.106]);
  helmet.name = "helmet";
  obj(
    helmet,
    helmetShape,
    fabric(texture(drawHelmet(vents), 1024, 512, 720)),
    0,
    0,
    0,
  );

  // The sun hat hangs behind the post by its cord, open side to the room.
  const sun = new T.Group();
  sun.name = "sun hat";
  sun.position.set(0.004, 1.028, -0.034);
  sun.rotation.set(-pi / 2, 0, 0);
  const turn = new T.Group();
  turn.rotation.y = 0.05;
  turn.add(sun);
  stand.add(turn);
  obj(sun, sunShape, fabric(texture(drawSunHat, 1024, 512, 721)), 0, 0, 0);

  // Alpine hat on top of the post, its brim against the first peg.
  const alpine = new T.Group();
  alpine.name = "alpine hat";
  alpine.position.set(0, 1.575, 0);
  alpine.rotation.set(-0.2, 0.28, 0, "YXZ");
  stand.add(alpine);
  obj(
    alpine,
    alpineShape,
    fabric(texture(drawAlpineHat, 1024, 512, 722)),
    0,
    0,
    0,
  );
  obj(
    alpine,
    bandShape,
    fabric(texture(drawAlpineBand, 1024, 48, 723)),
    0,
    0,
    0,
  );
  const barred = fabric(
    texture(drawBarredFeather, 128, 512, 724),
    T.DoubleSide,
  );
  const plume = new T.Group();
  plume.position.set(0.084, 0.034, -0.004);
  alpine.add(plume);
  for (const [length, width, bend, side, turn, rise] of [
    [0.25, 0.013, 0.02, -0.02, 3.42, 0.32],
    [0.23, 0.014, 0.03, 0.012, 3.55, 0.2],
    [0.2, 0.016, 0.03, 0.02, 3.3, 0.18],
    [0.19, 0.012, 0.0, -0.015, 3.62, 0.48],
    [0.13, 0.011, -0.01, 0, 3.4, 0.62],
  ])
    obj(
      plume,
      feather(length, width, bend, side),
      barred,
      0,
      0,
      0,
    ).rotation.set(-rise, turn, 0, "YXZ");
  obj(
    plume,
    tuftShape,
    fabric(texture(drawTuft, 64, 64, 725), T.DoubleSide),
    0.006,
    0.004,
    0.004,
  );

  place(
    hoodieShape(),
    fabric(texture(drawHoodie, 2048, 1024, 726), T.DoubleSide),
  ).name = "hoodie";
}
