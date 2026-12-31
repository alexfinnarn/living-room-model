// Smooth the remaining noise with widening passes that stay on one surface and
// stop at shadow edges. Arrays hold four values per texel. The fourth value of
// position is the chart number, or zero where the map is empty.
export function denoise(light, position, normal, size, passes = 3) {
  const kernel = [1 / 16, 1 / 4, 3 / 8, 1 / 4, 1 / 16];
  let from = despeckle(light, position, size);
  for (let pass = 0; pass < passes; pass++) {
    const to = new Float32Array(from),
      step = 1 << pass,
      limit = 0.12 / (pass + 1);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const a = 4 * (y * size + x),
          chart = position[a + 3];
        if (!(chart > 0)) continue;
        const l = Math.log(1e-3 + from[a] + from[a + 1] + from[a + 2]);
        let r = 0,
          g = 0,
          b = 0,
          total = 0;
        for (let j = -2; j <= 2; j++) {
          const v = y + j * step;
          if (v < 0 || v >= size) continue;
          for (let i = -2; i <= 2; i++) {
            const u = x + i * step;
            if (u < 0 || u >= size) continue;
            const c = 4 * (v * size + u);
            if (position[c + 3] !== chart) continue;
            const facing =
              normal[a] * normal[c] +
              normal[a + 1] * normal[c + 1] +
              normal[a + 2] * normal[c + 2];
            if (facing < 0.8) continue;
            const d =
              (Math.log(1e-3 + from[c] + from[c + 1] + from[c + 2]) - l) /
              limit;
            const w = kernel[i + 2] * kernel[j + 2] * Math.exp(-d * d * 0.5);
            r += w * from[c];
            g += w * from[c + 1];
            b += w * from[c + 2];
            total += w;
          }
        }
        to[a] = r / total;
        to[a + 1] = g / total;
        to[a + 2] = b / total;
      }
    from = to;
  }
  return from;
}
// Hold stray bright or dark texels close to the median of their neighbours.
function despeckle(light, position, size) {
  const out = new Float32Array(light),
    sum = (c) => light[c] + light[c + 1] + light[c + 2];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const a = 4 * (y * size + x),
        chart = position[a + 3],
        near = [];
      if (!(chart > 0)) continue;
      for (let v = Math.max(0, y - 2); v <= Math.min(size - 1, y + 2); v++)
        for (let u = Math.max(0, x - 2); u <= Math.min(size - 1, x + 2); u++) {
          const c = 4 * (v * size + u);
          if (position[c + 3] === chart) near.push(sum(c));
        }
      near.sort((p, q) => p - q);
      const middle = near[near.length >> 1],
        own = sum(a),
        held = Math.min(middle * 1.15, Math.max(middle * 0.87, own));
      if (own > 0)
        for (let k = 0; k < 3; k++) out[a + k] = (light[a + k] * held) / own;
    }
  return out;
}
// Grow each surface into the empty gaps so image compression and filtering do
// not pull darkness in from the edges.
export function spread(light, position, size, distance = 8) {
  const filled = new Uint8Array(size * size);
  for (let i = 0; i < filled.length; i++) filled[i] = position[i * 4 + 3] > 0;
  for (let pass = 0; pass < distance; pass++) {
    const added = [];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const at = y * size + x;
        if (filled[at]) continue;
        const sum = [0, 0, 0];
        let n = 0;
        for (const [i, j] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]) {
          const u = x + i,
            v = y + j,
            c = v * size + u;
          if (u < 0 || v < 0 || u >= size || v >= size || !filled[c]) continue;
          for (let k = 0; k < 3; k++) sum[k] += light[c * 4 + k];
          n++;
        }
        if (!n) continue;
        for (let k = 0; k < 3; k++) light[at * 4 + k] = sum[k] / n;
        added.push(at);
      }
    for (const at of added) filled[at] = 1;
  }
}
