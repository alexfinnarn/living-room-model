// An animal that explores the room. It starts on the floor somewhere, goes
// everywhere its body and its jumps allow, and reports what it stood on, so a
// test can ask whether a cat reaches her nest without naming the way.
//
// The body is an upright box as wide as the animal. Its length is ignored, so it
// turns corners that a real cat would have to bend around. It shows whether she
// could go somewhere, not whether she would.
// It follows the model hen in the shipping container project.
//
// body: width, height, step (taken in stride), lean (body past the feet), rise
//       and jump (highest and longest jump)
// area: x, z and y limits in metres. `through` puts a row of places exactly on a
//       z, because a tight gap could otherwise fall between rows.
const cell = 0.02;

// Everything solid as upright boxes. Other shapes go in by triangle, and a sloping
// board in slices, because one box around either would fill open space.
function solids(T, scene, half, area) {
  const out = [],
    corner = new T.Vector3(),
    add = (name, box) => {
      if (
        box.max.x > area.x[0] - half &&
        box.min.x < area.x[1] + half &&
        box.max.z > area.z[0] - half &&
        box.min.z < area.z[1] + half &&
        box.min.y < area.y
      )
        out.push({ name, box });
    };
  scene.traverseVisible((mesh) => {
    if (!mesh.isMesh) return;
    const { geometry, matrixWorld } = mesh;
    if (geometry.type === "BoxGeometry") {
      const { width: w, height: h, depth: d } = geometry.parameters,
        slices = Math.abs(mesh.rotation.z) < 0.01 ? 1 : Math.ceil(w / cell);
      for (let i = 0; i < slices; i++)
        add(
          mesh.name,
          new T.Box3(
            new T.Vector3(-w / 2 + (i * w) / slices, -h / 2, -d / 2),
            new T.Vector3(-w / 2 + ((i + 1) * w) / slices, h / 2, d / 2),
          ).applyMatrix4(matrixWorld),
        );
      return;
    }
    const at = geometry.getAttribute("position"),
      index = geometry.index,
      count = index ? index.count : at.count;
    for (let i = 0; i < count; i += 3) {
      const box = new T.Box3();
      for (let j = 0; j < 3; j++)
        box.expandByPoint(
          corner
            .fromBufferAttribute(at, index ? index.getX(i + j) : i + j)
            .applyMatrix4(matrixWorld),
        );
      add(mesh.name, box);
    }
  });
  return out;
}

export function explore(T, scene, body, { x: across, z: deep, y, through }) {
  const half = body.width / 2,
    shift = ((((through - deep[0]) / cell - 0.5) % 1) + 1) % 1,
    start = [across[0], deep[0] + shift * cell],
    nx = Math.floor((across[1] - start[0]) / cell),
    nz = Math.floor((deep[1] - start[1]) / cell),
    parts = Array.from({ length: nx * nz }, () => []),
    places = Array.from({ length: nx * nz }, () => []);
  for (const { name, box } of solids(T, scene, half, {
    x: across,
    z: deep,
    y,
  })) {
    const range = (low, high, from, count) => [
        Math.max(0, Math.floor((low - half - from) / cell)),
        Math.min(count - 1, Math.ceil((high + half - from) / cell)),
      ],
      [i0, i1] = range(box.min.x, box.max.x, start[0], nx),
      [k0, k1] = range(box.min.z, box.max.z, start[1], nz);
    for (let i = i0; i <= i1; i++)
      for (let k = k0; k <= k1; k++) {
        const dx = Math.max(
            box.min.x - start[0] - (i + 0.5) * cell,
            start[0] + (i + 0.5) * cell - box.max.x,
          ),
          dz = Math.max(
            box.min.z - start[1] - (k + 0.5) * cell,
            start[1] + (k + 0.5) * cell - box.max.z,
          );
        if (dx < half && dz < half)
          parts[i * nz + k].push({
            name,
            low: box.min.y,
            high: box.max.y,
            under: dx <= body.lean && dz <= body.lean,
          });
      }
  }
  // Whether the body is clear of everything with the feet at y, all the way up to
  // standing at `top`.
  const clear = (i, k, y, top = y) =>
    parts[i * nz + k].every(
      ({ low, high }) =>
        high <= y + body.step + 1e-6 || low >= top + body.height - 1e-6,
    );
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz; k++) {
      let last = Infinity;
      for (const { name, high } of parts[i * nz + k]
        .filter(({ under }) => under)
        .sort((a, b) => b.high - a.high)) {
        if (last - high <= body.step || high > y || !clear(i, k, high))
          continue;
        places[i * nz + k].push({
          ...{ i, k, on: name, y: high },
          ...{ x: start[0] + (i + 0.5) * cell, z: start[1] + (k + 0.5) * cell },
        });
        last = high;
      }
    }
  const sides = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ],
    at = (i, k) =>
      i < 0 || k < 0 || i >= nx || k >= nz ? [] : places[i * nz + k],
    every = places.flat();
  for (const p of every)
    p.edge = sides.some(
      ([di, dk]) =>
        !at(p.i + di, p.k + dk).some((q) => Math.abs(q.y - p.y) <= body.step),
    );
  // Up, across and down.
  function hop(a, b) {
    const up = Math.abs(a.y - b.y);
    if (up > body.rise) return false;
    if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 + up ** 2 > body.jump ** 2)
      return false;
    const top = Math.max(a.y, b.y),
      steps = Math.max(Math.abs(a.i - b.i), Math.abs(a.k - b.k));
    if (!clear(a.i, a.k, a.y, top) || !clear(b.i, b.k, b.y, top)) return false;
    for (let s = 1; s < steps; s++)
      if (
        !clear(
          Math.round(a.i + ((b.i - a.i) * s) / steps),
          Math.round(a.k + ((b.k - a.k) * s) / steps),
          top,
        )
      )
        return false;
    return true;
  }
  // Everywhere it gets to from the lowest place at x, z. `jumps: false` keeps its
  // feet on the ground, and `on` starts it on the lowest part of that name.
  return function from(x, z, { jumps = true, on } = {}) {
    const first = at(
      Math.floor((x - start[0]) / cell),
      Math.floor((z - start[1]) / cell),
    )
      .filter((p) => !on || p.on === on || p.on === "grip")
      .at(-1);
    if (!first) throw Error(`It does not fit at ${x}, ${z}`);
    const seen = new Set([first]);
    function walk(queue) {
      while (queue.length) {
        const a = queue.pop();
        for (const [di, dk] of sides)
          for (const b of at(a.i + di, a.k + dk))
            if (!seen.has(b) && Math.abs(b.y - a.y) <= body.step) {
              seen.add(b);
              queue.push(b);
            }
      }
    }
    walk([first]);
    const far = Math.ceil(body.jump / cell);
    for (let more = jumps; more; ) {
      more = false;
      for (const p of every) {
        if (seen.has(p)) continue;
        search: for (let di = -far; di <= far; di++)
          for (let dk = -far; dk <= far; dk++)
            for (const q of at(p.i + di, p.k + dk)) {
              // On the level, a shorter hop would join the edges instead.
              if (Math.abs(p.y - q.y) <= body.step && !(p.edge && q.edge))
                continue;
              if (!seen.has(q) || !hop(p, q)) continue;
              seen.add(p);
              walk([p]);
              more = true;
              break search;
            }
      }
    }
    return [...seen];
  };
}
