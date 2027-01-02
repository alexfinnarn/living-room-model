import * as T from "three/webgpu";
import { sx, sz, scratchingPost } from "../dimensions.js";

// Exercise mat, foam roller, bench cross-braces, shoe rack, shoes, braided
// round rug, scratching post, floor register, and black cat.
export function buildFloorDetails(ctx, walls) {
  const {
    scene,
    palette,
    glow,
    texture,
    grain,
    addMesh,
    addGroup,
    addBox,
    addPlane,
    addCylinder,
    addEllipsoid,
    addSegment,
    addObstacle,
    PI,
    HALF_PI,
  } = ctx;
  const { dark, black, white, wall } = palette;
  const { left } = walls;

  // Textured foam roller and mat beside the console.
  addBox(scene, -0.56, 0.008, 1.403, 1.19, 0.012, 0.674, "#302e2c");
  addCylinder(scene, -0.767, 0.209, 1.59, 0.079, 0.397, "#afa83b");
  addCylinder(scene, -0.767, 0.409, 1.59, 0.061, 0.003, black);
  for (let i = 0; i < 13; i++)
    addCylinder(
      scene,
      -0.767 + 0.075 * Math.sin(i * 0.483),
      0.21,
      1.59 + 0.075 * Math.cos(i * 0.483),
      0.011,
      0.392,
      "#c4b84c",
    );
  addObstacle(-0.767, 1.59, 0.164, 0.164);
  addObstacle(-1.585, 1.972, 1.17, 0.456);

  // Cross-braced bench and separate shoe rack.
  for (const u of [-0.14, 1.2])
    addSegment(left, [u, 0.045, 0.149], [1.06 - u, 0.337, 0.149], 0.014, white);
  for (const y of [0.08, 0.284, 0.51])
    addBox(left, -0.036, y, 0.592, 0.421, 0.026, 0.323, black);
  for (const u of [-0.23, 0.16])
    for (const v of [0.45, 0.738])
      addBox(left, u, 0.26, v, 0.022, 0.52, 0.022, dark);
  addObstacle(-1.958, 0.036, 0.323, 0.421);

  function shoes(x, z, yaw, sole, upper) {
    const pair = addGroup(scene, x, 0, z, yaw);
    for (const u of [-0.069, 0.069]) {
      addBox(pair, u, 0.025, 0, 0.11, 0.049, 0.283, sole, 0.024);
      addEllipsoid(pair, u, 0.062, 0, 0.054, 0.043, 0.138, upper);
      addEllipsoid(pair, u, 0.084, -0.06, 0.055, 0.044, 0.071, upper);
      addEllipsoid(pair, u, 0.115, -0.067, 0.039, 0.018, 0.05, black);
      for (let i = 0; i < 3; i++)
        addSegment(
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
        g.arc(0, 0, r, 0, 2 * PI);
        g.lineWidth = 10;
        g.strokeStyle = r > 447 ? "#8b887d" : "#ab967c";
        g.stroke();
        g.strokeStyle = r > 447 ? "#dedbd1" : "#e4ceb0";
        g.lineWidth = 6;
        g.lineCap = "round";
        g.beginPath();
        for (let j = 0; j < Math.floor(0.57 * r); j++) {
          const t = (j * 2 * PI) / Math.floor(0.57 * r);
          g.moveTo((r - 2) * Math.cos(t), (r - 2) * Math.sin(t));
          g.lineTo(
            (r + 2) * Math.cos(t + 5 / r),
            (r + 2) * Math.sin(t + 5 / r),
          );
        }
        g.stroke();
      }
    },
    1024,
    1024,
    601,
  );
  addMesh(
    scene,
    new T.CircleGeometry(0.836, 96),
    new T.MeshStandardMaterial({ map: rug }),
    0.192,
    0.013,
    0.352,
  ).rotation.x = -HALF_PI;
  addMesh(
    scene,
    new T.CylinderGeometry(0.836, 0.836, 0.013, 96, 1, true),
    "#8b887d",
    0.192,
    0.0065,
    0.352,
  );

  // Scratching post. A square column in ribbed sisal carpet, clawed to fluff
  // halfway up, between a collar on the base and a cap. Shaped after 2332.
  {
    const { x, z, height, base, collar, column, cap } = scratchingPost,
      post = addGroup(scene, x, 0, z),
      slab = 0.016,
      ply = 0.0265,
      top = height - ply,
      tall = top - slab,
      fluff = 0.44,
      fibreboard = grain("#9a6f49", 1, 602),
      seam = "#6b442a";
    post.scale.set(1 / sx, 1, 1 / sz);
    addBox(post, 0, slab / 2, 0, base, slab, base, fibreboard, 0.002);
    // The collar and cap are each two layers with a dark line between them.
    for (const [y, w] of [
      [slab, collar],
      [top, cap],
    ]) {
      addBox(post, 0, y + ply / 2, 0, w - 0.001, ply - 0.002, w - 0.001, seam);
      for (const v of [0.24, 0.76])
        addBox(post, 0, y + ply * v, 0, w, ply * 0.48, w, fibreboard);
    }
    addPlane(
      post,
      0,
      slab + ply + 0.0006,
      0,
      column + 0.004,
      column + 0.004,
      seam,
      -HALF_PI,
    );

    // Screw holes and a scar where something was once fixed to the cap.
    const holes = texture(
      (g, w, h, rand) => {
        g.fillStyle = "#a8835f";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) {
          g.fillStyle = i % 2 ? "#ffe2b41c" : "#4a240c1c";
          g.fillRect(rand() * w, rand() * h, 2, 2);
        }
        g.fillStyle = "#3a1f10";
        for (const [u, v, r] of [
          [0.54, 0.31, 3.5],
          [0.53, 0.76, 4],
          [0.39, 0.54, 4],
        ]) {
          g.beginPath();
          g.arc(u * w, v * h, r, 0, 2 * PI);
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
      603,
    );
    addPlane(
      post,
      0,
      height + 0.0006,
      0,
      cap - 0.001,
      cap - 0.001,
      new T.MeshStandardMaterial({ map: holes, roughness: 0.8 }),
      -HALF_PI,
    );

    // The carpet unrolled, two pixels to the millimetre. The sides run -Z, -X, +Z, +X.
    const straw = ["#eadcc4", "#d3bd9c", "#bda282", "#a0845f", "#dfcdb0"];
    const sisal = texture(
      (g, w, h, rand) => {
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
            g.fillStyle = rand() < 0.5 ? "#6f553830" : "#8f714c50";
            g.fillRect(i * pitch + 3, y + rand() * 2, pitch - 3, 2);
          }
        }
        // Uneven colour from handling.
        for (let i = 0; i < 260; i++) {
          g.fillStyle = i % 2 ? "#fff0d00c" : "#6b482a14";
          g.beginPath();
          g.ellipse(
            rand() * w,
            rand() * h,
            20 + rand() * 60,
            40 + rand() * 130,
            0,
            0,
            2 * PI,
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
        const bell = () => (rand() + rand() + rand()) / 1.5 - 1,
          clawed = (x) =>
            worn +
            45 * Math.sin(x / 47) +
            35 * Math.sin(x / 19 + 2) +
            330 * bell();
        for (let i = 0; i < 9000; i++) {
          const s = i % 9 < 4 ? 1 + rand() * 2 : rand() * 4,
            x = s * side,
            y = clawed(x);
          g.fillStyle = ["#b0906c", "#c9b190", "#9a7a57"][i % 3] + "20";
          g.beginPath();
          g.ellipse(
            x,
            y,
            5 + rand() * 12,
            6 + rand() * 22,
            rand() - 0.5,
            0,
            2 * PI,
          );
          g.fill();
        }
        for (let i = 0; i < 9000; i++) {
          const s = i % 9 < 4 ? 1 + rand() * 2 : rand() * 4,
            x = s * side,
            y = clawed(x),
            swirl = Math.sin(x / 31 + y / 53);
          hair(
            x,
            y,
            6 + rand() * 26,
            swirl * 16 + (rand() - 0.5) * 22,
            straw[i % 5] + "58",
            1 + rand(),
          );
        }
        // Claw marks lower down, darkest by the corner that faces the room.
        for (let i = 0; i < 90; i++)
          hair(
            side * (i % 3 ? 1 + bell() * 0.3 : rand() * 4),
            h - 460 + bell() * 260,
            14 + rand() * 60,
            (rand() - 0.5) * 12,
            "#5a3d2578",
            1 + rand() * 3,
          );
      },
      1152,
      Math.round(tall * 2000),
      604,
    );

    // Swelling in metres, by height and by distance around in sides.
    const swell = (u, y) =>
      0.0075 *
      Math.exp(-(((y - fluff + 0.02 * Math.sin(u * 2.3)) / 0.085) ** 2)) *
      (0.75 +
        0.45 * Math.cos(((u - 2.5) * PI) / 2) +
        0.2 * Math.sin(y * 70 + u));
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
    addMesh(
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
        (g, w, h, rand) => {
          g.fillStyle = "#ffffff03";
          g.fillRect(0, 0, w, h);
          for (let i = 0; i < 190; i++) {
            const y = h * (0.06 + 0.8 * rand()),
              reach = w * Math.sin((PI * y) / h) * (0.2 + 0.75 * rand() ** 2);
            g.strokeStyle = straw[i % 5];
            g.lineWidth = 1 + rand() * 1.5;
            g.beginPath();
            g.moveTo(0, y);
            g.bezierCurveTo(
              reach,
              y - 24 + rand() * 40,
              reach * 1.1,
              y - 10 + rand() * 50,
              reach * rand() * 0.8,
              y + 10 + rand() * 50,
            );
            g.stroke();
          }
        },
        128,
        512,
        605,
      ),
    });
    for (const [u, v, w, h] of [
      [-1, 1, 0.022, 0.15],
      [1, 1, 0.025, 0.15],
      [1, -1, 0.015, 0.12],
    ]) {
      const grp = addGroup(
        post,
        (u * column) / 2,
        fluff,
        (v * column) / 2,
        Math.atan2(-v, u),
      );
      addPlane(grp, w / 2, 0, 0, w, h, loose);
    }
    addObstacle(x, z, base / sx, base / sz);
  }

  // Floor register and black cat at the hall.
  addBox(scene, 1.172, 0.009, 2.03, 0.59, 0.014, 0.288, black);
  for (let i = 0; i < 26; i++)
    addBox(
      scene,
      0.902 + i * 0.021,
      0.018,
      2.03,
      0.006,
      0.006,
      0.261,
      "#534e47",
    );

  const cat = addGroup(scene, 2.243, 0, 1.268, -1.91);
  cat.name = "cat";
  const fur = "#1e1b21";
  addEllipsoid(cat, 0, 0.247, 0, 0.105, 0.124, 0.226, fur);
  for (const u of [-0.062, 0.062])
    for (const v of [-0.123, 0.133]) {
      addEllipsoid(cat, u, 0.137, v, 0.035, 0.129, 0.038, fur);
      addEllipsoid(cat, u, 0.028, v + 0.014, 0.036, 0.028, 0.055, fur);
    }
  addEllipsoid(cat, 0, 0.36, 0.186, 0.105, 0.099, 0.093, fur);
  for (const u of [-0.059, 0.059]) {
    addMesh(
      cat,
      new T.ConeGeometry(0.049, 0.111, 12),
      fur,
      u,
      0.443,
      0.176,
    ).rotation.z = -u * 5;
    addEllipsoid(
      cat,
      u * 0.67,
      0.371,
      0.272,
      0.017,
      0.012,
      0.008,
      glow("#c7c958"),
    );
    addEllipsoid(cat, u * 0.67, 0.371, 0.279, 0.004, 0.01, 0.004, black);
  }
  addEllipsoid(cat, 0, 0.341, 0.28, 0.011, 0.007, 0.006, "#766265");
  addMesh(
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
  addObstacle(2.243, 1.268, 0.466, 0.215);
}
