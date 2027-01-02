import { bodies } from "./body.js";
import { posture } from "./seat.js";

// What you look like while playing: plain shapes that face +Z with their feet at
// zero, and legs that swing as far as they travel. Sizes follow body.js. A human has
// an outfit, "farmer" or "pajamas".
export function createFigure(T, who, outfit) {
  const group = new T.Group(),
    materials = [],
    swings = [],
    spins = [];
  group.name = "player";
  const paint = (color, roughness = 0.85) => {
      const m = new T.MeshStandardMaterial({ color, roughness });
      materials.push(m);
      return m;
    },
    put = (geometry, material, [x, y, z], parent = group) => {
      const mesh = new T.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    },
    ball = (material, [w, h, d], at, parent) => {
      const mesh = put(new T.SphereGeometry(0.5, 20, 14), material, at, parent);
      mesh.scale.set(w, h, d);
      return mesh;
    },
    limb = (material, radius, long, at, parent) =>
      put(new T.CapsuleGeometry(radius, long, 4, 10), material, at, parent),
    // Something that swings from a joint. `phase` is 0 or half a turn.
    joint = (at, phase, reach) => {
      const pivot = new T.Group();
      pivot.position.set(...at);
      group.add(pivot);
      swings.push({ pivot, phase, reach });
      return pivot;
    };
  let stride = 1;
  // A person's leg, in two parts with a knee. Returns the thigh and the shin.
  const knees = [],
    hipsAt = 0.88,
    shinAt = -0.42;
  function legs(s) {
    const thigh = joint([s * 0.087, hipsAt, 0], s > 0 ? 0 : Math.PI, 0.5),
      shin = new T.Group();
    shin.position.y = shinAt;
    thigh.add(shin);
    knees.push({ thigh, shin, phase: s > 0 ? 0 : Math.PI });
    return [thigh, shin];
  }

  // Ready for bed, in a hoodie, plaid pajama bottoms and slippers.
  if (outfit === "pajamas") {
    stride = 1.4;
    const fleece = paint(0x6f7f78, 0.95),
      seam = paint(0x5b6a64, 0.95),
      plaid = paint(0xffffff, 0.95),
      skin = paint(0xb07a5a, 0.7),
      hair = paint(0x4a3526),
      cord = paint(0xe6e0d2),
      fluff = paint(0x8a7763, 1);
    plaid.map = checked(
      T,
      [
        [201, 210, 222],
        [86, 110, 152],
        [38, 52, 88],
      ],
      [6, 9],
    );
    // Loose, and bunched at the hem.
    limb(fleece, 0.15, 0.32, [0, 1.16, 0]).scale.set(1.24, 1, 0.86);
    put(
      new T.CylinderGeometry(0.158, 0.15, 0.06, 24),
      seam,
      [0, 0.91, 0],
    ).scale.set(1.24, 1, 0.9);
    ball(plaid, [0.34, 0.2, 0.24], [0, 0.87, 0]);
    // The front pocket, the hood lying on the back, and its cords.
    const pocket = ball(seam, [0.25, 0.13, 0.05], [0, 1.03, 0.118]);
    pocket.rotation.x = 0.06;
    const hood = ball(fleece, [0.27, 0.2, 0.15], [0, 1.4, -0.1]);
    hood.rotation.x = 0.35;
    put(
      new T.TorusGeometry(0.085, 0.034, 10, 24).rotateX(Math.PI / 2),
      fleece,
      [0, 1.435, 0.005],
    ).scale.set(1.15, 1, 1);
    for (const s of [-1, 1])
      limb(cord, 0.005, 0.12, [s * 0.035, 1.33, 0.132]).rotation.x = -0.12;
    limb(skin, 0.05, 0.08, [0, 1.45, 0]);
    ball(skin, [0.17, 0.23, 0.2], [0, 1.58, 0.01]);
    ball(hair, [0.195, 0.19, 0.21], [0, 1.625, -0.016]);
    // It has been a long day.
    for (const [x, y, z] of [
      [-0.05, 1.71, -0.03],
      [0.03, 1.72, 0],
      [0.065, 1.69, -0.05],
    ])
      ball(hair, [0.06, 0.05, 0.07], [x, y, z]);
    for (const s of [-1, 1]) {
      const [leg, shin] = legs(s);
      limb(plaid, 0.082, 0.3, [0, -0.2, 0], leg);
      limb(plaid, 0.078, 0.26, [0, -0.19, 0], shin);
      ball(fluff, [0.115, 0.085, 0.28], [0, -0.417, 0.045], shin);
      const arm = joint([s * 0.212, 1.36, 0], s > 0 ? Math.PI : 0, 0.4);
      arm.rotation.z = s * 0.08;
      limb(fleece, 0.058, 0.4, [0, -0.23, 0], arm);
      put(
        new T.CylinderGeometry(0.046, 0.044, 0.05, 16),
        seam,
        [0, -0.485, 0],
        arm,
      );
      ball(skin, [0.075, 0.11, 0.085], [0, -0.55, 0], arm);
    }
  }
  // A farmer, in a straw hat, overalls and rubber boots.
  if (outfit === "farmer") {
    stride = 1.4;
    const shirt = paint(0xffffff),
      denim = paint(0x3d5878),
      skin = paint(0xb07a5a, 0.7),
      hair = paint(0x4a3526),
      straw = paint(0xd9b867, 0.95),
      band = paint(0x5a3522),
      boots = paint(0x3f4a2c, 0.6),
      brass = paint(0xc9a24a, 0.4);
    shirt.map = checked(
      T,
      [
        [222, 205, 182],
        [176, 72, 60],
        [112, 28, 26],
      ],
      [9, 7],
    );
    const chest = limb(shirt, 0.135, 0.34, [0, 1.17, 0]);
    chest.scale.set(1.25, 1, 0.8);
    // Overalls: a waist, a bib in front, a lower panel behind, and two straps.
    const waist = put(
      new T.CylinderGeometry(0.15, 0.145, 0.24, 24),
      denim,
      [0, 0.98, 0],
    );
    waist.scale.set(1.2, 1, 0.84);
    ball(denim, [0.34, 0.22, 0.24], [0, 0.88, 0]);
    put(new T.BoxGeometry(0.22, 0.24, 0.02), denim, [0, 1.2, 0.112]);
    put(new T.BoxGeometry(0.1, 0.08, 0.012), denim, [0, 1.22, 0.126]);
    put(new T.BoxGeometry(0.17, 0.16, 0.02), denim, [0, 1.16, -0.112]);
    for (const s of [-1, 1]) {
      put(
        new T.TorusGeometry(0.118, 0.016, 8, 20, Math.PI).rotateY(Math.PI / 2),
        denim,
        [s * 0.085, 1.27, 0],
      ).scale.set(1.5, 1.05, 1);
      ball(brass, [0.026, 0.026, 0.014], [s * 0.085, 1.29, 0.124]);
    }
    limb(skin, 0.05, 0.08, [0, 1.45, 0]);
    ball(skin, [0.17, 0.23, 0.2], [0, 1.57, 0.01]);
    ball(hair, [0.185, 0.17, 0.195], [0, 1.6, -0.018]);
    const hat = new T.Group();
    hat.position.set(0, 1.64, -0.005);
    hat.rotation.x = -0.06;
    group.add(hat);
    const brim = put(
      new T.CylinderGeometry(0.2, 0.215, 0.014, 32),
      straw,
      [0, 0, 0],
      hat,
    );
    brim.scale.z = 1.08;
    put(
      new T.CylinderGeometry(0.085, 0.108, 0.1, 28),
      straw,
      [0, 0.055, 0],
      hat,
    );
    ball(straw, [0.17, 0.035, 0.17], [0, 0.105, 0], hat);
    put(
      new T.CylinderGeometry(0.106, 0.11, 0.028, 28),
      band,
      [0, 0.02, 0],
      hat,
    );
    for (const s of [-1, 1]) {
      const [leg, shin] = legs(s);
      limb(denim, 0.077, 0.3, [0, -0.2, 0], leg);
      limb(denim, 0.073, 0.1, [0, -0.06, 0], shin);
      limb(boots, 0.072, 0.2, [0, -0.25, 0], shin);
      ball(boots, [0.115, 0.1, 0.28], [0, -0.41, 0.05], shin);
      const arm = joint([s * 0.205, 1.36, 0], s > 0 ? Math.PI : 0, 0.4);
      arm.rotation.z = s * 0.08;
      // Sleeves rolled up to the elbow.
      limb(shirt, 0.052, 0.2, [0, -0.13, 0], arm);
      limb(skin, 0.037, 0.24, [0, -0.36, 0], arm);
      ball(skin, [0.075, 0.11, 0.085], [0, -0.55, 0], arm);
    }
  }
  if (who === "cat") {
    stride = 0.32;
    const fur = paint(0x1e1b21, 0.75),
      eyes = new T.MeshBasicMaterial({ color: 0xc7c958 });
    ball(fur, [0.13, 0.14, 0.34], [0, 0.19, -0.02]);
    ball(fur, [0.115, 0.105, 0.11], [0, 0.265, 0.17]);
    for (const s of [-1, 1]) {
      const ear = put(new T.ConeGeometry(0.022, 0.05, 10), fur, [
        s * 0.034,
        0.32,
        0.165,
      ]);
      ear.rotation.z = -s * 0.25;
      ball(eyes, [0.02, 0.016, 0.01], [s * 0.026, 0.275, 0.221]);
      for (const z of [0.1, -0.13]) {
        const leg = joint([s * 0.038, 0.17, z], s * z > 0 ? 0 : Math.PI, 0.55);
        limb(fur, 0.018, 0.12, [0, -0.082, 0], leg);
        ball(fur, [0.04, 0.028, 0.055], [0, -0.156, 0.01], leg);
      }
    }
    const curve = [
      [0, 0.22, -0.17],
      [0, 0.28, -0.25],
      [0.02, 0.38, -0.28],
      [0, 0.45, -0.25],
    ].map((v) => new T.Vector3(...v));
    put(
      new T.TubeGeometry(new T.CatmullRomCurve3(curve), 16, 0.014, 8),
      fur,
      [0, 0, 0],
    );
  }
  if (who === "hen") {
    stride = 0.3;
    // The colors of the rest of the flock.
    const feathers = paint(0x6e3c24, 0.9),
      comb = paint(0xa3231c),
      horn = paint(0xc79a3a);
    ball(feathers, [0.16, 0.19, 0.27], [0, 0.22, 0]);
    limb(feathers, 0.036, 0.1, [0, 0.33, 0.11]).rotation.x = 0.35;
    ball(feathers, [0.065, 0.07, 0.075], [0, 0.415, 0.14]);
    ball(comb, [0.012, 0.045, 0.06], [0, 0.455, 0.14]);
    put(new T.ConeGeometry(0.013, 0.04, 8), horn, [0, 0.41, 0.19]).rotation.x =
      Math.PI / 2;
    ball(feathers, [0.05, 0.17, 0.1], [0, 0.31, -0.14]).rotation.x = -0.5;
    for (const s of [-1, 1]) {
      ball(feathers, [0.03, 0.12, 0.19], [s * 0.075, 0.235, -0.01]);
      const leg = joint([s * 0.04, 0.15, 0], s > 0 ? 0 : Math.PI, 0.6);
      limb(horn, 0.007, 0.12, [0, -0.072, 0], leg);
      ball(horn, [0.05, 0.012, 0.075], [0, -0.143, 0.015], leg);
    }
  }
  if (who === "drone") {
    const shell = paint(0xd8d9d6, 0.5),
      dark = paint(0x25282b, 0.5),
      blur = new T.MeshBasicMaterial({
        color: 0x1a1c1e,
        transparent: true,
        opacity: 0.35,
        side: T.DoubleSide,
      });
    ball(shell, [0.13, 0.075, 0.2], [0, 0.06, 0]);
    ball(dark, [0.05, 0.05, 0.05], [0, 0.045, 0.09]);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const arm = limb(dark, 0.009, 0.13, [x * 0.07, 0.07, z * 0.07]);
        arm.lookAt(x * 9, 0.07, z * 9);
        arm.rotateX(Math.PI / 2);
        limb(dark, 0.013, 0.03, [x * 0.115, 0.075, z * 0.115]);
        const prop = put(
          new T.CircleGeometry(0.06, 20, 0, 2.2).rotateX(-Math.PI / 2),
          blur,
          [x * 0.115, 0.108, z * 0.115],
        );
        prop.castShadow = false;
        spins.push(prop);
        limb(dark, 0.007, 0.03, [x * 0.05, 0.015, z * 0.05]);
      }
  }

  // Everything above a person's hips leans as one.
  const upper = new T.Group(),
    grown = who === "human" ? bodies.human.height / 1.72 : 1;
  if (who === "human") {
    const thighs = knees.map(({ thigh }) => thigh);
    upper.position.y = hipsAt;
    for (const part of [...group.children])
      if (!thighs.includes(part)) {
        part.position.y -= hipsAt;
        upper.add(part);
      }
    group.add(upper);
    group.scale.setScalar(grown);
  }
  // Hips above the seat, and the middle of the ankle above whatever holds it.
  const sizes = { leg: 0.84 * grown, hips: 0.1, sole: 0.045 };

  let phase = 0,
    swing = 0;
  return {
    group,
    materials,
    // Whether it has to be drawn again even when nothing else changes.
    busy: spins.length > 0,
    // `gone` is how far it moved, and `speed` how fast.
    // How high the feet of the figure are when its hips are on a seat.
    rests: (seat) => (seat ? seat.seat + sizes.hips - hipsAt * grown : null),
    animate(dt, { gone, speed, standing, seat, sat = 0 }) {
      phase += (gone / stride) * 2 * Math.PI;
      const ease = Math.min(1, dt * 12),
        want = !standing ? 0.7 : Math.min(1, speed / stride);
      swing += ((gone > 0 || !standing ? want : 0) - swing) * ease;
      for (const { pivot, phase: p, reach } of swings)
        pivot.rotation.x = Math.sin(phase + p) * reach * swing;
      for (const { shin, phase: p } of knees)
        shin.rotation.x = Math.max(0, -Math.cos(phase + p)) * 0.7 * swing;
      if (knees.length) {
        const to = seat
            ? posture(seat, sizes)
            : { lean: 0, hip: 0, knee: 0, arm: 0 },
          mix = (from, goal) => from + (goal - from) * sat;
        upper.rotation.x = -to.lean * sat;
        for (const { thigh, shin } of knees) {
          thigh.rotation.x = mix(thigh.rotation.x, to.hip);
          shin.rotation.x = mix(shin.rotation.x, to.knee);
        }
        for (const { pivot } of swings)
          if (pivot.parent === upper)
            pivot.rotation.x = mix(pivot.rotation.x, to.arm);
      }
      for (const [i, prop] of spins.entries())
        prop.rotation.y += dt * (i % 2 ? 31 : -31);
      // A drone leans into its flight.
      if (spins.length)
        group.rotation.x +=
          (Math.min(0.3, speed * 0.05) - group.rotation.x) * ease;
      return swing > 0.01;
    },
    dispose() {
      group.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
    },
  };
}

// Checked cloth, from its light, middle and dark color.
function checked(T, colors, repeat) {
  const n = 16,
    data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const dark = (i % n < n / 2) + (Math.floor(i / n) < n / 2);
    data.set(colors[dark], i * 4);
    data[i * 4 + 3] = 255;
  }
  const map = new T.DataTexture(data, n, n);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(...repeat);
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
