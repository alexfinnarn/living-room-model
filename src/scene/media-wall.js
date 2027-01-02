import * as T from "three/webgpu";
import { sx, sz, tv, mediaStand, entryHooks } from "../dimensions.js";
import shape_hoodie from "../cloth/hoodie.bin";
import shape_puffer from "../cloth/puffer.bin";
import shape_shell from "../cloth/shell.bin";
import { cloth } from "../cloth.js";

// Two-bay black-ash media stand and props, TV, tall carton, figure-8 antenna,
// hook rail, and draped garments by the entry door.
export function buildMediaWall(ctx, walls) {
  const {
    glossy,
    palette,
    texture,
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
  const { wood, dark, black, white, wall } = palette;
  const { front } = walls;

  // Two-bay media stand in black wood. Built in metres, with local X toward the
  // entry door and Z = 0 at the centre of its depth.
  const media = addGroup(front, -mediaStand.x, 0, 2.2 - mediaStand.z);
  media.scale.set(1 / sx, 1, 1 / sz);
  {
    const { x, z, width, depth, height } = mediaStand,
      ash = new T.MeshStandardMaterial({
        roughness: 0.5,
        map: texture(
          (g, w, h, rand) => {
            g.fillStyle = "#1b1b1e";
            g.fillRect(0, 0, w, h);
            for (let i = 0; i < 2600; i++) {
              const u = rand() * w,
                v = rand() * h,
                long = 30 + rand() * 150;
              g.fillStyle = i % 3 ? "#08080a55" : "#55555c30";
              for (const s of [0, w]) g.fillRect(u - s, v, long, 1);
            }
          },
          512,
          512,
          501,
        ),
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
      return addMesh(media, shape, ash, x, y, z);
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
      board(
        u * side,
        (under + 0.04) / 2,
        0,
        0.018,
        under - 0.04,
        2 * face - leg,
      );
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
    addObstacle(x, z, width / sx, depth / sz);
  }

  // Left bay. Game console with two controllers, dark cases and a boxed set.
  addBox(media, -0.215, 0.397, 0.02, 0.295, 0.064, 0.23, white, 0.006);
  addBox(media, -0.255, 0.389, 0.1355, 0.17, 0.004, 0.002, black);
  addCylinder(media, -0.085, 0.4, 0.135, 0.006, 0.002, dark).rotation.x =
    HALF_PI;
  for (const u of [-0.285, -0.145]) {
    const pad = addGroup(media, u, 0.429, 0.045);
    addEllipsoid(pad, 0, 0.022, 0, 0.056, 0.022, 0.032, white);
    for (const s of [-1, 1]) {
      addEllipsoid(
        pad,
        s * 0.05,
        0.016,
        0.03,
        0.019,
        0.018,
        0.046,
        white,
      ).rotation.y = s * 0.3;
      addCylinder(pad, s * 0.026, 0.042, 0.002, 0.007, 0.012, dark);
    }
  }
  addBox(media, -0.47, 0.42, -0.03, 0.14, 0.11, 0.2, black, 0.012);
  addBox(media, -0.585, 0.41, 0.02, 0.018, 0.09, 0.13, "#2a8fc4", 0.004);
  addBox(media, -0.15, 0.205, -0.02, 0.2, 0.17, 0.21, wall);
  addBox(media, -0.15, 0.305, -0.02, 0.206, 0.03, 0.216, "#b3203c");

  // A book lying flat, with its pages toward the room and the spine on the left.
  function volume(x, y, z, w, h, d, cover, yaw = 0) {
    const grp = addGroup(media, x, y, z, yaw);
    addBox(grp, 0.002, h / 2, -0.002, w - 0.006, h - 0.006, d - 0.006, white);
    for (const v of [0.0015, h - 0.0015])
      addBox(grp, 0, v, 0, w, 0.003, d, cover);
    addBox(grp, 0.0015 - w / 2, h / 2, 0, 0.003, h, d, cover);
  }

  // Right bay. Parts bag, zipped case and books, with a power strip below.
  addBox(
    media,
    0.09,
    0.425,
    0.07,
    0.1,
    0.07,
    0.11,
    "#9ea5aa",
    0.028,
  ).rotation.y = 0.3;
  addBox(
    media,
    0.105,
    0.452,
    0.08,
    0.055,
    0.04,
    0.07,
    "#5f8fc0",
    0.018,
  ).rotation.y = -0.2;
  addBox(media, 0.255, 0.4125, 0.02, 0.195, 0.045, 0.22, "#77767a", 0.02);
  addBox(media, 0.255, 0.4525, 0.02, 0.193, 0.041, 0.218, "#85848a", 0.02);
  volume(0.55, 0.39, 0.015, 0.22, 0.036, 0.25, "#5b2f25");
  addBox(media, 0.535, 0.447, 0.02, 0.075, 0.042, 0.2, white);
  addBox(media, 0.6145, 0.447, 0.02, 0.084, 0.042, 0.2, "#3a78b5");
  addBox(media, 0.35, 0.2, -0.1, 0.175, 0.16, 0.05, "#6b6a6e");
  addBox(media, 0.35, 0.29, -0.1, 0.175, 0.02, 0.05, "#a39c8d");
  ["#28483d", black, wall, black, "#3b2b2b", dark, "#d2703a", white].forEach(
    (c, i) => {
      const h = 0.2 - 0.013 * ((i * 3) % 4);
      addBox(media, 0.462 + i * 0.026, 0.12 + h / 2, -0.128, 0.0235, h, 0.1, c);
    },
  );
  volume(0.5, 0.12, 0.045, 0.17, 0.018, 0.21, "#3f6f58", -0.25);
  {
    const strip = addGroup(media, 0.49, 0.1515, 0.075, 0.12);
    addBox(strip, 0, 0, 0, 0.25, 0.027, 0.046, white, 0.008);
    for (let i = 0; i < 6; i++)
      addBox(strip, -0.1 + i * 0.03, 0.0135, 0, 0.013, 0.002, 0.018, "#6d6963");
    addBox(strip, 0.095, 0.0135, 0, 0.022, 0.003, 0.016, black);
    const cord = new T.CatmullRomCurve3(
      [
        [0.123, 0, 0],
        [0.155, 0.02, -0.01],
        [0.14, 0.06, -0.05],
        [0.07, 0.045, -0.075],
        [0.02, 0.012, -0.05],
      ].map((v) => new T.Vector3(...v)),
    );
    addMesh(strip, new T.TubeGeometry(cord, 24, 0.004, 8), white, 0, 0, 0);
  }

  // On top, a small computer, a streaming box, post, earbuds, phone and glasses.
  addBox(media, -0.6, 0.591, 0.07, 0.05, 0.002, 0.085, "#cdbb9c").rotation.y =
    0.7;
  addBox(media, -0.49, 0.599, 0.03, 0.066, 0.018, 0.092, "#b8283a", 0.003);
  addBox(media, -0.49, 0.612, 0.029, 0.067, 0.012, 0.092, white, 0.004);
  addBox(media, -0.39, 0.6075, 0.03, 0.1, 0.035, 0.1, black, 0.012);
  {
    const post = addGroup(media, 0.31, 0.591, 0.118, 0.42);
    addBox(post, 0, 0, 0, 0.15, 0.002, 0.1, white);
    addBox(post, -0.04, 0.0015, 0.012, 0.066, 0.001, 0.07, "#2f57a0");
    addBox(post, -0.038, 0.0025, 0.016, 0.054, 0.001, 0.046, white);
  }
  addEllipsoid(media, 0.43, 0.602, 0.05, 0.032, 0.013, 0.025, white);
  addBox(
    media,
    0.495,
    0.5945,
    0.118,
    0.075,
    0.009,
    0.11,
    wall,
    0.004,
  ).rotation.y = -0.4;
  addBox(media, 0.495, 0.6, 0.118, 0.066, 0.003, 0.1, dark).rotation.y = -0.4;
  for (const u of [0.592, 0.648]) {
    addEllipsoid(media, u, 0.611, 0.1, 0.025, 0.021, 0.005, black);
    addSegment(
      media,
      [u, 0.612, 0.098],
      [u * 1.02, 0.595, -0.03],
      0.003,
      black,
    );
  }
  addSegment(media, [0.612, 0.615, 0.1], [0.628, 0.615, 0.1], 0.003, black);
  for (const v of [0.02, 0.062])
    addSegment(
      media,
      [0.53, 0.596, v],
      [0.67, 0.596, 0.05 - v],
      0.006,
      "#dd6a25",
    );

  // Sloping metal foot, bezel, glossy screen, and neck of the TV.
  addBox(media, 0, 0.622, 0.0375, 0.43, 0.006, 0.11, "#737378").rotation.x =
    0.6;
  const tvX = -tv.x,
    tvOut = 2.2 - tv.z;
  addBox(
    front,
    tvX,
    tv.y,
    tvOut,
    (tv.width + tv.frame) / sx,
    tv.height + tv.frame,
    tv.depth,
    black,
    0.017,
  ).name = "TV bezel";
  const glass = new T.MeshStandardMaterial({
    color: "#08080b",
    roughness: 0.12,
  });
  glossy.push(glass);
  addPlane(
    front,
    tvX,
    tv.y + tv.raise,
    tvOut + tv.depth / 2 + 0.002,
    tv.width / sx,
    tv.height,
    glass,
  ).name = "TV screen";
  addBox(front, tvX, 0.6375, tvOut - 0.005, 0.152, 0.095, 0.042, black);

  // Tall carton, figure-8 TV antenna, and coat hook rail.
  addBox(front, 0.887, 1.075, 0.092, 0.274, 0.97, 0.165, "#af8b5a");
  for (let i = 0; i < 2; i++)
    addMesh(
      front,
      new T.TorusGeometry(0.124, 0.033, 12, 48),
      black,
      0.863,
      1.985 - 0.268 * i,
      0.157,
    );
  addSegment(front, [0.4, 2.08, 0.12], [1.32, 2.08, 0.12], 0.007, black);
  addEllipsoid(front, 0.863, 1.852, 0.19, 0.044, 0.044, 0.037, dark);
  addBox(front, 1.53, entryHooks.railY, 0.054, 0.957, 0.082, 0.052, wood);
  for (let i = 0; i < 4; i++)
    addSegment(
      front,
      [entryHooks.firstX + i * entryHooks.spacing, 1.41, 0.092],
      [entryHooks.firstX + i * entryHooks.spacing, 1.49, 0.123],
      0.011,
      black,
    );

  // Clothes shaped by npm run drape, in metres along the wall. Their textures
  // have a column each for the body, the two sleeves and the hood or collar.
  // The body runs from the hem up, the sleeves from the shoulder down.
  function fabric(color, roughness, seed, draw) {
    const map = texture(
      (g, w, h, rand) => {
        g.fillStyle = color;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 60000; i++) {
          g.fillStyle = i % 2 ? "#ffffff0c" : "#00000018";
          g.fillRect(rand() * w, rand() * h, 1, 3);
        }
        for (let part = 0; part < 4; part++) {
          const seam = (v, size, c = "#0000006b") => {
            g.fillStyle = c;
            g.fillRect((part * w) / 4, (1 - v) * h - size / 2, w / 4, size);
          };
          draw(g, part, seam, (part * w) / 4, w / 4, h, rand);
        }
      },
      2048,
      1024,
      seed,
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

  const fleece = fabric("#54353e", 1, 502, (g, part, seam, x, w, h) => {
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
    nylon = fabric("#29272a", 0.5, 503, (g, part, seam, x, w, h, rand) => {
      for (let i = 1; i < channels[part]; i++) {
        const y = 1 - i / channels[part];
        seam(y, 4, "#00000080");
        // Puckers where the stitches gather the cloth.
        for (let k = 0; k < 90; k++) {
          g.fillStyle = k % 2 ? "#0000002c" : "#ffffff07";
          const size = 6 + rand() * 22;
          g.fillRect(x + rand() * w, (1 - y) * h - size * rand(), 2, size);
        }
      }
    }),
    softshell = fabric("#37353a", 0.9, 504, (g, part, seam) => {
      seam(part ? 0.95 : 0.04, 3);
    });
  glossy.push(nylon);

  const clothes = addGroup(front, 0, 0, 0);
  clothes.name = "clothes";
  clothes.scale.set(1 / sx, 1, 1 / sz);
  addMesh(clothes, cloth(shape_hoodie), fleece, 0, 0, 0);
  addMesh(clothes, cloth(shape_shell), softshell, 0, 0, 0);
  // Down fills each channel between two rows of stitches.
  addMesh(
    clothes,
    cloth(shape_puffer, (part, u, v) =>
      part === 3
        ? 0
        : 0.0055 * Math.sqrt(Math.abs(Math.sin(v * PI * channels[part]))),
    ),
    nylon,
    0,
    0,
    0,
  );

  // Red cap on the second hook.
  addEllipsoid(front, 1.394, 1.344, 0.178, 0.115, 0.112, 0.099, "#be182b");
  addEllipsoid(
    front,
    1.394,
    1.258,
    0.245,
    0.109,
    0.022,
    0.108,
    "#a5182b",
  ).rotation.x = 0.46;
}
