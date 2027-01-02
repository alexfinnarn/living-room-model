// Finds somewhere to sit near a person, from the shapes that are drawn. It prefers
// a seat with something to lean on and somewhere to put the feet up.
//
// It knows hard shapes only. A real cushion sinks, and comfort is not tested.

// Shares of body height. guess, from common drawing proportions.
const parts = { thigh: 0.245, shin: 0.265, torso: 0.52 };

// Returns { x, z, heading, seat, feet, back, up } in metres, or null. `seat` and
// `feet` are heights, `back` is how far behind the hips the support is, or null,
// and `up` says whether the legs lie stretched out.
export function findSeat(
  { body, me, solids },
  heading = 0,
  {
    reach = 2.2,
    ground = () => -Infinity,
    // What is for sitting on, as { back }, when shapes alone cannot tell.
    seatAt = () => ({ back: true }),
  } = {},
) {
  const floor = me.y,
    [thigh, shin, torso] = [parts.thigh, parts.shin, parts.torso].map(
      (v) => v * body.height,
    ),
    known = new Map();
  // The highest thing at a spot that is no taller than a seated person.
  function top(x, z) {
    const key = Math.round(x / 0.02) + "," + Math.round(z / 0.02);
    if (known.has(key)) return known.get(key);
    let high = Math.max(floor, ground(x, z));
    solids.some(x, z, 0.02, (low, h) => {
      if (low < floor + 1.1 && h > high) high = h;
      return false;
    });
    known.set(key, high);
    return high;
  }
  // The best seat is near a spot just ahead.
  const ahead = [
    me.x + Math.sin(heading) * 0.5,
    me.z + Math.cos(heading) * 0.5,
  ];
  let best = null;
  for (let dx = -reach; dx <= reach; dx += 0.08)
    for (let dz = -reach; dz <= reach; dz += 0.08) {
      if (Math.hypot(dx, dz) > reach) continue;
      const [x, z] = [me.x + dx, me.z + dz],
        kind = seatAt(x, z),
        seat = top(x, z);
      if (!kind) continue;
      if (seat < floor + 0.25 || seat > floor + 0.66) continue;
      const around = [
        [0.13, 0.13],
        [-0.13, 0.13],
        [0.13, -0.13],
        [-0.13, -0.13],
      ].map(([u, v]) => top(x + u, z + v));
      if (around.some((h) => Math.abs(h - seat) > 0.07)) continue;
      if (solids.hit(x, z, 0.13, seat + 0.1, seat + torso)) continue;
      for (let i = 0; i < 16; i++) {
        const way = (i * Math.PI) / 8,
          [u, v] = [Math.sin(way), Math.cos(way)],
          // The highest thing across the width of both legs, this far ahead.
          line = (d) =>
            Math.max(
              ...[-0.13, 0, 0.13].map((w) =>
                top(x + u * d + v * w, z + v * d - u * w),
              ),
            );
        let thighs = true;
        for (let d = 0.15; d < thigh; d += 0.07)
          if (line(d) > seat + 0.06) thighs = false;
        if (!thighs) continue;
        let clear = true;
        for (let d = thigh; d <= thigh + shin + 0.08; d += 0.07)
          if (line(d) > seat + 0.08) clear = false;
        const heel = line(thigh + shin - 0.04),
          up = clear && heel > seat - 0.25,
          // Or with the feet on the floor, and room for shins and toes.
          down = [0, 0.08, 0.16].every((d) => line(thigh + d) < floor + 0.06);
        if (!up && !down) continue;
        let back = null;
        // Something to lean on, across the whole back and not only at a corner.
        for (let d = 0.14; kind.back && d < 0.38 && back === null; d += 0.04)
          if (
            [-0.15, 0, 0.15].every((w) =>
              [d, d + 0.06].some(
                (e) => top(x - u * e + v * w, z - v * e - u * w) > seat + 0.3,
              ),
            )
          )
            back = d;
        const cost =
          Math.hypot(x - ahead[0], z - ahead[1]) +
          (back === null ? 2 : back) +
          (up ? 0 : 0.5) +
          // Square to the room, as furniture usually is.
          0.4 * Math.abs(Math.sin(2 * way));
        if (!best || cost < best.cost)
          best = {
            ...{ cost, x, z, heading: way, seat, back, up },
            feet: up ? heel : floor,
          };
      }
    }
  return best;
}

// How the joints bend for a seat. Angles turn about the hips and knees of the
// figure, whose legs are `leg` long with the knee halfway.
export function posture({ seat, feet, back, up }, { leg, hips, sole }) {
  const high = seat + hips - feet - sole,
    half = leg / 2,
    bend = (v) => Math.asin(Math.max(-0.3, Math.min(0.95, v))),
    lean =
      back === null
        ? 0.06
        : Math.max(0.1, Math.min(0.65, Math.atan((back - 0.05) / 0.38)));
  if (up)
    return {
      lean,
      hip: -(Math.PI / 2 - bend(high / leg)),
      knee: 0.04,
      arm: 0.1,
    };
  const hip = -(Math.PI / 2 - bend((high - half) / half));
  return { lean, hip, knee: -hip, arm: -0.55 };
}
