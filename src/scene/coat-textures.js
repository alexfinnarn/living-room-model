// Procedural canvas texture drawing routines for the hats, caps, helmet, and
// hoodie on the coat stand.
import * as T from "three/webgpu";
import { createRandom } from "./random.js";

const { sin, abs, PI: pi } = Math;

export const fabric = (map, side = T.FrontSide) =>
  new T.MeshStandardMaterial({ map, side, roughness: 0.92 });

export function speckle(
  g,
  w,
  h,
  light,
  dark,
  count = 9000,
  rand = createRandom(1),
) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = i % 2 ? light : dark;
    g.fillRect(rand() * w, rand() * h, 2, 1);
  }
}

// A smooth line through the middles between points, or a filled shape.
export function curve(g, color, width, points, fill) {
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

export function stroke(g, color, width, points, closed) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (closed) g.closePath();
  g.stroke();
}

export const loft = (g, color, w, h, rand = createRandom(1)) => {
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, "#ffffff12", "#00000020", 26000, rand);
};

// Six panels, seams, eyelets and sweatband. The front is in the middle. Net fills
// the panels behind the front pair. Badge draws around the middle of the front.
export const drawCap = ({
  color,
  rear = color,
  inside,
  band,
  seam,
  net,
  badge,
}) =>
  function (g, w, h, rand) {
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
    speckle(g, w, h, "#ffffff10", "#00000018", 9000, rand);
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

export const drawBill = ({ color, under, edge, seam }) =>
  function (g, w, h, rand) {
    const mid = h / 2;
    g.fillStyle = color;
    g.fillRect(0, 0, w, mid);
    g.fillStyle = under;
    g.fillRect(0, mid, w, mid);
    speckle(g, w, h, "#ffffff10", "#00000018", 3000, rand);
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

export const caps = {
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

// Pattern metres to pixels. The back of the hoodie is on the left.
export function drawHoodie(g, w, h, rand) {
  const k = h / 1.1,
    at = (x, y, front = 0) => [w / 4 + (front * w) / 2 + x * k, h - y * k];
  loft(g, "#2f2f35", w, h, rand);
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

export const drawHelmet = (vents) =>
  function (g, w, h, rand) {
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
    speckle(g, w, h, "#ffffff08", "#00000014", 4000, rand);
  };

export function drawSunHat(g, w, h, rand) {
  loft(g, "#34343b", w, h, rand);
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
}

export function drawAlpineHat(g, w, h, rand) {
  loft(g, "#3d514c", w, h, rand);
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
}

export function drawAlpineBand(g, w, h) {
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
}

export function drawBarredFeather(g, w, h, rand) {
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
  speckle(g, w, h, "#ffffff10", "#00000020", 3000, rand);
}

export function drawTuft(g, w, h) {
  g.fillStyle = "#c9a92c";
  g.fillRect(0, 0, w, h);
  for (let x = 2; x < w; x += 5)
    stroke(g, x % 2 ? "#e2c84c" : "#94791c", 1.5, [
      [x, 0],
      [x, h],
    ]);
}
