// Hats, caps, helmet and hoodie on the coat stand. Shapes are in metres. A hat
// has its opening at zero height, its crown along Y and its front along Z.
import * as T from "three/webgpu";
import { pegs } from "./coatstand.js";
import cloth from "./hoodie.json";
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

const fabric = (map, side = T.FrontSide) =>
  new T.MeshStandardMaterial({ map, side, roughness: 0.92 });
function speckle(g, w, h, light, dark, count = 9000) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = i % 2 ? light : dark;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 1);
  }
}
// A smooth line through the middles between points, or a filled shape.
function curve(g, color, width, points, fill) {
  g.fillStyle = g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  g.moveTo(...points[0]);
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i],
      [p, q] = points[i + 1],
      last = i === points.length - 2;
    g.quadraticCurveTo(x, y, last ? p : (x + p) / 2, last ? q : (y + q) / 2);
  }
  if (fill) g.fill();
  else g.stroke();
}
function stroke(g, color, width, points, closed) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (closed) g.closePath();
  g.stroke();
}
// Six panels, seams, eyelets and sweatband. The front is in the middle. Net fills
// the panels behind the front pair. Badge draws around the middle of the front.
const drawCap = ({ color, rear = color, inside, band, seam, net, badge }) =>
  function (g, w, h) {
    const mid = h / 2;
    g.fillStyle = rear;
    g.fillRect(0, 0, w, mid);
    g.fillStyle = color;
    g.fillRect(w / 3, 0, w / 3, mid);
    if (net)
      for (let x = 0; x < w; x += 6)
        for (let y = 0; y < mid; y += 6)
          if (x < w / 3 - 4 || x > (w * 2) / 3) {
            g.fillStyle = net;
            g.fillRect(x + ((y / 6) % 2) * 3, y, 3, 3);
          }
    g.fillStyle = inside;
    g.fillRect(0, mid, w, mid);
    speckle(g, w, h, "#ffffff10", "#00000018");
    for (let i = 0; i <= 6; i++) {
      const x = (i * w) / 6;
      stroke(g, seam, 3, [
        [x, 0],
        [x, mid],
      ]);
      g.fillStyle = "#00000040";
      for (const side of [-7, 6])
        for (let y = 0; y < mid; y += 7) g.fillRect(x + side, y, 1.5, 4);
      g.fillStyle = "#00000055";
      g.fillRect(x - 6, mid, 12, mid);
      g.fillStyle = seam;
      g.beginPath();
      g.arc(x + w / 12, mid * 0.36, 5, 0, 7);
      g.fill();
    }
    g.fillStyle = band;
    g.fillRect(0, h - mid * 0.24, w, mid * 0.24);
    badge?.(g, w / 2, mid * 0.56);
  };
const drawBill = ({ color, under, edge, seam }) =>
  function (g, w, h) {
    const mid = h / 2;
    g.fillStyle = color;
    g.fillRect(0, 0, w, mid);
    g.fillStyle = under;
    g.fillRect(0, mid, w, mid);
    speckle(g, w, h, "#ffffff10", "#00000018", 3000);
    for (let i = 1; i < 7; i++)
      for (const half of [0, mid])
        stroke(g, seam, 1.2, [
          [0, half + (i * mid) / 7],
          [w, half + (i * mid) / 7],
        ]);
    g.fillStyle = edge;
    g.fillRect(0, 0, w, mid * 0.07);
    g.fillRect(0, mid, w, mid * 0.07);
  };
const caps = {
  green: {
    color: "#339a7d",
    rear: "#2b2d2f",
    net: "#17191a",
    inside: "#292a2d",
    band: "#1f2123",
    seam: "#27725e",
    bill: {
      color: "#2a2b2f",
      under: "#2f3136",
      edge: "#232527",
      seam: "#191a1b",
    },
    strap: "#232527",
    badge(g, x, y) {
      g.fillStyle = "#1a2320";
      g.beginPath();
      g.arc(x, y, 34, 0, 7);
      g.fill();
      for (const r of [32, 20]) {
        g.strokeStyle = "#b99a55";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.stroke();
      }
      stroke(g, "#b99a55", 4, [
        [x - 10, y + 9],
        [x, y - 11],
        [x + 10, y + 9],
      ]);
    },
  },
  grey: {
    color: "#635f67",
    inside: "#3d3b41",
    band: "#323136",
    seam: "#4a474f",
    bill: {
      color: "#615d67",
      under: "#4e4b53",
      edge: "#524f57",
      seam: "#4b4952",
    },
    strap: "#4a474f",
    badge(g, x, y) {
      g.fillStyle = "#a02c35";
      g.beginPath();
      g.ellipse(x - 16, y, 34, 25, -0.2, 0, 7);
      g.fill();
      for (const [dx, dy, l] of [
        [2, -8, 46],
        [6, 3, 40],
        [8, 14, 30],
      ])
        stroke(g, "#c9c8c4", 8, [
          [x + dx, y + dy],
          [x + dx + l, y + dy - 7],
        ]);
      stroke(g, "#d9d7d0", 3, [
        [x - 48, y + 4],
        [x - 30, y + 24],
        [x + 4, y + 26],
      ]);
    },
  },
  white: {
    color: "#dedacf",
    rear: "#d6d2c8",
    net: "#8d8a82",
    inside: "#b9b4a8",
    band: "#c4562a",
    seam: "#bdb8ac",
    bill: {
      color: "#dcd8cd",
      under: "#c9c4b8",
      edge: "#d2cdc1",
      seam: "#bcb7ab",
    },
    strap: "#d8d4ca",
    badge(g, x, y) {
      stroke(g, "#77736c", 6, [
        [x - 14, y + 8],
        [x + 12, y - 10],
      ]);
    },
  },
  dark: {
    color: "#31564c",
    inside: "#25332f",
    band: "#2a2b2e",
    seam: "#244039",
    bill: {
      color: "#77747a",
      under: "#6b686e",
      edge: "#d0632c",
      seam: "#5e5b61",
    },
    strap: "#2a413c",
  },
};
const loft = (g, color, w, h) => {
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, "#ffffff12", "#00000020", 26000);
};
// Pattern metres to pixels. The back of the hoodie is on the left.
function drawHoodie(g, w, h) {
  const k = h / 1.1,
    at = (x, y, front = 0) => [w / 4 + (front * w) / 2 + x * k, h - y * k];
  loft(g, "#2f2f35", w, h);
  for (const front of [0, 1]) {
    // Folds too fine for the light map. They gather toward the hood.
    for (let i = 0; i < 6; i++) {
      const x = -0.25 + 0.1 * i + 0.03 * sin(i * 5.1),
        low = 0.1 + 0.3 * abs(sin(i * 2.7)),
        high = 0.76 + 0.28 * abs(sin(i * 1.9)),
        fold = (shift) =>
          [
            [x, low],
            [x * 0.9 + 0.006 * sin(i), (low + 0.6) / 2],
            [x * 0.62, 0.62],
            [x * 0.42, 0.74],
            [x * 0.4, high],
          ].map(([p, q]) => at(p + shift, q, front));
      for (const wide of [70, 48, 26]) curve(g, "#0000000c", wide, fold(0));
      for (const wide of [56, 30]) curve(g, "#ffffff04", wide, fold(0.04));
    }
    // Ribbed hem and cuffs, neck and sleeve seams.
    g.fillStyle = "#26262b";
    g.fillRect(...at(-0.3, 0.062, front), 0.6 * k, 0.062 * k);
    for (let x = -0.3; x < 0.3; x += 0.006)
      stroke(g, "#00000050", 2, [at(x, 0, front), at(x, 0.06, front)]);
    stroke(g, "#0d0d10", 3, [at(-0.3, 0.064, front), at(0.3, 0.064, front)]);
    for (const s of [-1, 1]) {
      stroke(g, "#26262b", 34, [
        at(s * 0.364, 0.197, front),
        at(s * 0.464, 0.237, front),
      ]);
      stroke(g, "#101013", 3, [
        at(s * 0.272, 0.455, front),
        at(s * 0.2, 0.6, front),
        at(s * 0.18, 0.705, front),
      ]);
    }
    stroke(g, "#18181b", 3, [
      at(-0.1, 0.735, front),
      at(0, 0.72, front),
      at(0.1, 0.735, front),
    ]);
  }
  // Zip and drawcords.
  stroke(g, "#0c0c0e", 14, [at(0, 0, 1), at(0, 0.76, 1)]);
  stroke(g, "#8f8f94", 4, [at(0, 0.01, 1), at(0, 0.75, 1)]);
  for (const s of [-1, 1])
    stroke(g, "#b9b7b2", 6, [
      at(s * 0.045, 0.765, 1),
      at(s * 0.056, 0.62, 1),
      at(s * 0.05, 0.5, 1),
    ]);
  // The seahorse print, redrawn by eye from references 2345 and 2349 on a grid of
  // 0.28 mm with Y down.
  const ink = "#cfc6b8",
    print = ([x, y]) => at(-0.035 + (x - 520) * 0.00028, 0.6 - y * 0.00028),
    part = (width, points, fill) =>
      curve(g, ink, width * 0.00028 * k, points.map(print), fill);
  g.fillStyle = "#0c0c0f";
  curve(
    g,
    "#0c0c0f",
    1,
    [
      [505, 295],
      [462, 130],
      [500, 90],
      [590, 190],
      [700, 170],
      [800, 260],
      [810, 380],
      [890, 480],
      [890, 540],
      [760, 600],
      [670, 690],
      [680, 850],
      [625, 990],
      [540, 1120],
      [640, 1260],
      [560, 1370],
      [420, 1370],
      [290, 1270],
      [230, 1060],
      [250, 800],
      [190, 520],
      [350, 415],
      [505, 295],
    ].map(print),
    true,
  );
  // Back and ear, crest, face, jaw, then the chest.
  part(40, [
    [140, 508],
    [195, 506],
    [270, 460],
    [360, 412],
    [405, 345],
    [460, 308],
    [508, 292],
  ]);
  part(44, [
    [508, 292],
    [486, 215],
    [455, 130],
    [492, 78],
    [530, 125],
    [565, 178],
    [604, 215],
    [632, 250],
  ]);
  part(38, [
    [590, 178],
    [628, 165],
    [652, 196],
    [668, 170],
    [706, 158],
    [728, 186],
    [752, 172],
    [762, 215],
  ]);
  for (const [x, y, lean] of [
    [628, 200, 24],
    [664, 190, 20],
    [702, 190, 4],
    [738, 200, -4],
  ])
    part(13, [
      [x, y],
      [x + lean / 2, y + 24],
      [x + lean, y + 52],
    ]);
  part(38, [
    [752, 205],
    [800, 262],
    [808, 340],
    [822, 400],
    [856, 430],
    [858, 474],
    [898, 468],
    [902, 520],
    [880, 556],
    [838, 558],
    [812, 596],
    [770, 588],
    [736, 640],
    [690, 682],
    [648, 668],
  ]);
  part(40, [
    [655, 675],
    [668, 740],
    [682, 830],
    [672, 920],
    [628, 1010],
    [585, 1100],
    [520, 1130],
  ]);
  part(12, [
    [632, 800],
    [612, 900],
    [570, 1010],
    [525, 1090],
  ]);
  part(
    1,
    [
      [522, 566],
      [560, 530],
      [610, 520],
      [730, 545],
      [700, 604],
      [662, 634],
      [600, 616],
      [522, 566],
    ],
    true,
  );
  for (let i = 0; i < 9; i++) {
    const x = 560 + i * 18;
    stroke(g, "#0c0c0f", 1.5, [print([x, 518]), print([x - 8, 552])]);
  }
  part(
    1,
    [
      [712, 320],
      [760, 322],
      [760, 400],
      [720, 436],
      [664, 424],
      [664, 350],
      [712, 320],
    ],
    true,
  );
  curve(
    g,
    "#0c0c0f",
    1,
    [
      [734, 342],
      [760, 345],
      [758, 388],
      [730, 396],
      [708, 384],
      [712, 346],
      [734, 342],
    ].map(print),
    true,
  );
  // Curled tail.
  part(36, [
    [130, 1046],
    [225, 1050],
    [232, 1160],
    [290, 1290],
    [440, 1395],
    [600, 1350],
    [650, 1255],
    [560, 1175],
    [470, 1190],
    [470, 1130],
    [540, 1120],
  ]);
  part(60, [
    [470, 1200],
    [418, 1240],
    [440, 1300],
    [480, 1270],
  ]);
}

// Everything on the stand. Obj, oval and texture are the helpers from scene.js.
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
  function cap(name, peg, around, lean, along) {
    const look = caps[name],
      hat = hang(peg, around, lean, along, [0, 0.009, -0.0985]);
    hat.name = name + " cap";
    obj(hat, capShape, fabric(texture(drawCap(look), 1024, 512)), 0, 0, 0);
    obj(
      hat,
      billShape,
      fabric(texture(drawBill(look.bill), 512, 256)),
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
    fabric(
      texture(
        (g, w, h) => {
          g.fillStyle = "#111114";
          g.fillRect(0, 0, w, h);
          const r = h * 0.49;
          g.fillStyle = "#46474d";
          g.beginPath();
          g.arc(w / 4, h / 2, h / 2, 0, 7);
          g.fill();
          // A paler stripe each side and dark vents, as in reference 2328.
          for (const s of [-1, 1]) {
            stroke(g, "#5d5f66", r * 0.1, [
              [w / 4 + s * r * 0.18, h / 2 - r * 0.8],
              [w / 4 + s * r * 0.2, h / 2],
              [w / 4 + s * r * 0.15, h / 2 + r * 0.8],
            ]);
            for (const [x, z, a, b, turn] of vents) {
              g.fillStyle = "#08080a";
              g.beginPath();
              g.ellipse(
                w / 4 + s * x * r,
                h / 2 - z * r,
                a * r * 0.9,
                b * r * 0.9,
                s * turn,
                0,
                7,
              );
              g.fill();
            }
          }
          speckle(g, w, h, "#ffffff08", "#00000014", 4000);
        },
        1024,
        512,
      ),
    ),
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
  obj(
    sun,
    sunShape,
    fabric(
      texture(
        (g, w, h) => {
          loft(g, "#34343b", w, h);
          for (const top of [0, h / 2]) {
            for (let i = 0; i < 11; i++) {
              const y = top + h / 2 - 3 - (i * h * 0.21) / 11;
              stroke(g, "#141417", 1.5, [
                [0, y],
                [w, y],
              ]);
            }
            g.fillStyle = "#1a1a1e";
            g.fillRect(0, top + h * 0.235, w, h * 0.035);
          }
        },
        1024,
        512,
      ),
    ),
    0,
    0,
    0,
  );

  // Alpine hat on top of the post, its brim against the first peg.
  const alpine = new T.Group();
  alpine.name = "alpine hat";
  alpine.position.set(0, 1.575, 0);
  alpine.rotation.set(-0.2, 0.28, 0, "YXZ");
  stand.add(alpine);
  obj(
    alpine,
    alpineShape,
    fabric(
      texture(
        (g, w, h) => {
          loft(g, "#3d514c", w, h);
          // Stitched edge, sweatband and label.
          for (const y of [h / 2 - 7, h - 7])
            stroke(g, "#2b3f34", 3, [
              [0, y],
              [w, y],
            ]);
          g.fillStyle = "#2a3932";
          g.fillRect(0, h * 0.72, w, h * 0.08);
          g.fillStyle = "#d8d5cb";
          g.fillRect(w * 0.4, h * 0.73, w * 0.05, h * 0.06);
        },
        1024,
        512,
      ),
    ),
    0,
    0,
    0,
  );
  obj(
    alpine,
    bandShape,
    fabric(
      texture(
        (g, w, h) => {
          g.fillStyle = "#5d6a5a";
          g.fillRect(0, 0, w, h);
          for (let x = -h; x < w + h; x += 10)
            stroke(g, x % 20 ? "#39463a" : "#7d8874", 4, [
              [x, h],
              [x + h * 0.6, 0],
            ]);
          for (const y of [h / 3, (2 * h) / 3])
            stroke(g, "#2b362d", 4, [
              [0, y],
              [w, y],
            ]);
        },
        1024,
        48,
      ),
    ),
    0,
    0,
    0,
  );
  const barred = fabric(
    texture(
      (g, w, h) => {
        g.fillStyle = "#7a5c3e";
        g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 22) {
          stroke(g, "#2e2119", 7, [
            [0, y + 8],
            [w / 2, y],
            [w, y + 8],
          ]);
          stroke(g, "#a98c66", 2, [
            [0, y + 15],
            [w / 2, y + 7],
            [w, y + 15],
          ]);
        }
        stroke(g, "#d0b88f", 4, [
          [w / 2, 0],
          [w / 2, h],
        ]);
        speckle(g, w, h, "#ffffff10", "#00000020", 3000);
      },
      128,
      512,
    ),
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
    fabric(
      texture(
        (g, w, h) => {
          g.fillStyle = "#c9a92c";
          g.fillRect(0, 0, w, h);
          for (let x = 2; x < w; x += 5)
            stroke(g, x % 2 ? "#e2c84c" : "#94791c", 1.5, [
              [x, 0],
              [x, h],
            ]);
        },
        64,
        64,
      ),
      T.DoubleSide,
    ),
    0.006,
    0.004,
    0.004,
  );

  place(
    hoodieShape(),
    fabric(texture(drawHoodie, 2048, 1024), T.DoubleSide),
  ).name = "hoodie";
}
