// A body that moves through the scene and is stopped by what is drawn there. The
// same folder is used in the living room and shipping container projects, so copy
// a change to the other one.
//
// Nothing here draws, so tests can send a body around without a page. `T` is the
// Three.js the scene was made with.

// Metres, and metres a second. `step` is taken in stride, `rise` is the highest
// jump, and `lean` is how far the body reaches past the feet. `eye` is where the camera looks from, and `back` how far behind it stays.
export const bodies = {
  // 5 ft 9 in, as told by Alex. The rest is a guess. The container's doorstep is
  // 36 cm high.
  human: {
    ...{ width: 0.36, height: 1.753, step: 0.38, rise: 0.4, eye: 1.64 },
    ...{ walk: 1.4, run: 3.2, back: 2.4, lean: 0.1 },
  },
  // Width, height, step, lean and rise match the model cat in the living room's tests.
  cat: {
    ...{ width: 0.12, height: 0.3, step: 0.1, rise: 0.61, eye: 0.27 },
    ...{ walk: 0.9, run: 2.6, back: 1, lean: 0.03 },
  },
  // Width, height, step and lean match the model hen in the container's tests. The rise
  // is her easy jump of 80 cm at 45 degrees.
  hen: {
    ...{ width: 0.16, height: 0.35, step: 0.1, rise: 0.57, eye: 0.38 },
    ...{ walk: 0.7, run: 2, back: 1.1, lean: 0.04 },
  },
  // guess, for a small camera drone
  drone: {
    ...{ width: 0.34, height: 0.12, step: 0, rise: 0, eye: 0.06 },
    ...{ walk: 2.5, run: 7, back: 1.5, climb: 1.6, lean: 0.17 },
    ...{ flies: true },
  },
};

const cell = 0.125,
  slice = 0.025,
  gravity = 9.81,
  tiny = 1e-4,
  place = (v) => Math.floor(v / cell) + 32768,
  key = (i, k) => i * 65536 + k;

// Everything visible under `root` as upright boxes, sorted into columns. Shapes go
// in by triangle and sloping boards in slices, because one box around a whole wall
// would fill its doorways. Parts named in `ignore` are left out.
export function createSolids(T, root, ignore = []) {
  const at = [],
    columns = new Map(),
    wide = [],
    box = new T.Box3(),
    size = new T.Vector3(),
    matrix = new T.Matrix4();
  function add({ min, max }) {
    const n = at.length;
    at.push(min.x, min.y, min.z, max.x, max.y, max.z);
    const [i0, i1, k0, k1] = [min.x, max.x, min.z, max.z].map(place);
    if ((i1 - i0 + 1) * (k1 - k0 + 1) > 4000) return wide.push(n);
    for (let i = i0; i <= i1; i++)
      for (let k = k0; k <= k1; k++) {
        const list = columns.get(key(i, k));
        if (list) list.push(n);
        else columns.set(key(i, k), [n]);
      }
  }
  function addMesh({ geometry }, world) {
    if (geometry.type === "BoxGeometry") {
      const { width, height, depth } = geometry.parameters,
        sides = [width, height, depth],
        e = world.elements,
        // Level and square to the room, so that one box fits exactly.
        square = [0, 4, 8].every((c) => {
          const v = [e[c], e[c + 1], e[c + 2]].map(Math.abs);
          return Math.max(...v) > 0.9999 * Math.hypot(...v);
        }),
        long = sides.indexOf(Math.max(...sides)),
        count = square ? 1 : Math.ceil(sides[long] / slice);
      for (let i = 0; i < count; i++) {
        const from = sides.map((v) => -v / 2),
          to = sides.map((v) => v / 2);
        from[long] = sides[long] * (i / count - 0.5);
        to[long] = sides[long] * ((i + 1) / count - 0.5);
        box.min.set(...from);
        box.max.set(...to);
        add(box.applyMatrix4(world));
      }
      return;
    }
    const points = geometry.getAttribute("position"),
      { index } = geometry,
      count = index ? index.count : points.count;
    for (let i = 0; i < count; i += 3) {
      const [a, b, c] = [i, i + 1, i + 2].map((j) =>
        new T.Vector3()
          .fromBufferAttribute(points, index ? index.getX(j) : j)
          .applyMatrix4(world),
      );
      addTriangle(a, b, c);
    }
  }
  // A box around a large slanted triangle would fill open space, so it is halved
  // across its longest side until the boxes hug it.
  function addTriangle(a, b, c) {
    box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c);
    box.getSize(size);
    const thin = Math.min(size.x, size.y, size.z),
      long = Math.max(size.x, size.y, size.z);
    if (thin < slice || long < 2 * slice) return add(box);
    const sides = [
        [a, b, c],
        [b, c, a],
        [c, a, b],
      ],
      [p, q, r] = sides.reduce((far, side) =>
        side[0].distanceToSquared(side[1]) > far[0].distanceToSquared(far[1])
          ? side
          : far,
      ),
      middle = p.clone().add(q).multiplyScalar(0.5);
    addTriangle(p, middle, r);
    addTriangle(middle, q, r);
  }
  (function visit(o) {
    if (!o.visible || ignore.includes(o.name)) return;
    if (o.isInstancedMesh)
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, matrix);
        addMesh(o, matrix.premultiply(o.matrixWorld));
      }
    else if (o.isMesh) addMesh(o, o.matrixWorld);
    o.children.forEach(visit);
  })(root);

  const boxes = Float64Array.from(at);
  // Calls `found(low, high)` for each part over or under a square, until it
  // returns true.
  function some(x, z, half, found) {
    const check = (n) =>
      boxes[n] < x + half - tiny &&
      boxes[n + 3] > x - half + tiny &&
      boxes[n + 2] < z + half - tiny &&
      boxes[n + 5] > z - half + tiny &&
      found(boxes[n + 1], boxes[n + 4]);
    for (let i = place(x - half); i <= place(x + half); i++)
      for (let k = place(z - half); k <= place(z + half); k++)
        if (columns.get(key(i, k))?.some(check)) return true;
    return wide.some(check);
  }
  return {
    some,
    // Whether anything is between two heights.
    hit: (x, z, half, from, to) =>
      some(x, z, half, (low, high) => high > from + tiny && low < to - tiny),
  };
}

// A body in a place. `ground` gives the height of the ground, where it is not a
// drawn part, and `limit` says whether a spot is still on the map.
export function createBody(
  body,
  solids,
  { ground = () => -Infinity, limit = () => true, ceiling = Infinity } = {},
) {
  const half = body.width / 2,
    me = { x: 0, y: 0, z: 0, fall: 0, standing: false },
    fits = (x, z, y) =>
      limit(x, z) &&
      ground(x, z) <= y + body.step + tiny &&
      !solids.hit(x, z, half, y + body.step, y + body.height);
  // The highest thing to stand on that is no more than a step up.
  function support(x, z, y) {
    let top = ground(x, z);
    solids.some(x, z, body.lean, (low, high) => {
      if (high <= y + body.step + tiny && high > top) top = high;
      return false;
    });
    return top;
  }
  function go(x, z) {
    let y = me.y;
    if (me.standing) {
      const top = support(x, z, y);
      // Down a ramp or a step, the feet stay on it. Farther is a fall.
      if (top > y || (top >= y - body.step && fits(x, z, top))) y = top;
    }
    if (!fits(x, z, y)) return false;
    Object.assign(me, { x, y, z });
    return true;
  }
  // Blocked by an edge it only just touches, it shifts over, as anyone would.
  function pass(x, z) {
    if (go(x, z)) return true;
    const [dx, dz] = [x - me.x, z - me.z],
      far = Math.hypot(dx, dz);
    for (let off = 0.003; off <= Math.min(0.06, half); off += 0.003)
      for (const s of [off, -off]) {
        const [u, v] = [(-dz / far) * s, (dx / far) * s];
        if (!fits(x + u, z + v, me.y)) continue;
        const shift = Math.min(1, far / off);
        return go(me.x + u * shift, me.z + v * shift);
      }
    return false;
  }
  // Puts it at the nearest place to stand, no more than a step above y.
  function put(x, z, y) {
    me.fall = 0;
    for (let far = 0; far < 5; far += 0.06)
      for (let i = 0; i < (far ? 24 : 1); i++) {
        const a = (i * Math.PI) / 12,
          [u, v] = [x + far * Math.cos(a), z + far * Math.sin(a)],
          top = body.flies ? y : support(u, v, y);
        if (top === -Infinity || !fits(u, v, top)) continue;
        Object.assign(me, { x: u, y: top, z: v, standing: !body.flies });
        return true;
      }
    return false;
  }
  // Moves for a moment. `x` and `z` are speeds, and `climb` is from -1 to 1.
  function move(dt, { x = 0, z = 0, jump = false, climb = 0 }) {
    const before = [me.x, me.y, me.z];
    if (jump && me.standing && body.rise) {
      me.fall = Math.sqrt(2 * gravity * body.rise);
      me.standing = false;
    }
    // Small steps, so that it cannot pass through anything thin.
    const fastest = Math.max(
        Math.hypot(x, z),
        Math.abs(me.fall) + gravity * dt,
        Math.abs(climb * (body.climb ?? 0)),
      ),
      parts = Math.max(1, Math.ceil((fastest * dt) / 0.02)),
      t = dt / parts;
    for (let i = 0; i < parts; i++) {
      // The main direction goes first, and may shift over to get past an edge.
      const along = Math.abs(x) >= Math.abs(z);
      if (along && x) pass(me.x + x * t, me.z);
      if (z) (along ? go : pass)(me.x, me.z + z * t);
      if (!along && x) go(me.x + x * t, me.z);
      const lift = body.flies ? climb * body.climb : me.fall;
      if (me.standing && !body.flies) {
        if (support(me.x, me.z, me.y) < me.y - tiny) me.standing = false;
        continue;
      }
      const up = me.y + lift * t;
      if (!body.flies) me.fall -= gravity * t;
      const top = support(me.x, me.z, me.y);
      if (up <= top && lift <= 0) {
        me.y = Math.max(top, body.flies ? top : -Infinity);
        me.fall = 0;
        me.standing = !body.flies;
      } else if (up + body.height < ceiling && fits(me.x, me.z, up)) me.y = up;
      else {
        // A bumped head, or an edge that holds it until it steps clear.
        me.standing = !body.flies && lift <= 0;
        me.fall = 0;
      }
    }
    return Math.hypot(me.x - before[0], me.z - before[2]);
  }
  return {
    ...{ body, me, solids, put, move, fits },
    // The height of whatever is straight below.
    below: () => {
      let top = ground(me.x, me.z);
      solids.some(me.x, me.z, 0.01, (low, high) => {
        if (high <= me.y + 0.05 && high > top) top = high;
        return false;
      });
      return top;
    },
  };
}
