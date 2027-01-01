# The hoodie and black jacket on the hooks

## Recommendation

**Simulate the maroon one. Model the black one directly.**

- **Maroon is a hoodie.** It is thin, soft and hangs from one point by its hood. Gravity makes that shape, so a cloth simulation suits it.
- **Black is a quilted puffer jacket.** Its shape comes from stuffed rows held by stitching. A cloth solver would give you a limp black sheet unless you also simulate the quilting and filling. A short function gets closer to the photos, and there is one below.

Run the simulation once, offline, and save the resting shape as a mesh. Nothing in the room moves the clothes, so a live simulation would cost frame time for no visible gain. The baked light would also stop matching.

I have not run the hoodie simulation. I did run the puffer function and drew its output on its own, outside the room. It gave a tapered jacket with drooping rows and closed edges.

## Why they look stiff now

Mostly the outline, and cloth physics alone would not fix that. I compared `captures/tv.png` with references 2327 and 2334 and calibration photo 2348. Photo sizes are estimates, good to roughly 10%.

| | Now | In the photos |
| --- | --- | --- |
| Hoodie, width at the hook | 0.21 m, the same all the way down | About 0.08 m, pinched |
| Hoodie, widest point | 0.21 m | About 0.4 m, near the hem and cuffs |
| Hoodie, overall length | 1.23 m | About 1.2 m, so keep this |
| Hoodie parts | One rounded box | Hood, body, and two sleeves hanging past the hem |
| Puffer, width | 0.33 m from top to bottom, plus two separate arm boxes | Narrow at the hook, about 0.4 m at the hem |
| Puffer, rows | 9 rows, 9 cm apart, level | Roughly 16 rows, 5 cm apart, drooping at the outer edge |
| Hanging from | Puffer is centred between hooks 3 and 4 | Puffer on hook 3, and a separate smooth black jacket on hook 4 |

The hoodie colour is also too red. The photos show a browner, duller maroon. Try something near `#5a3435` and judge it after a bake.

## Two things to settle first

**1. The hook rail is too far from the corner.** In 2327 and 2334 it ends a few centimetres from the corner by the door. In the model the gap is 0.44 m. As a result, hook 1 is only 0.10 m from the cardboard box, and a 0.4 m wide hoodie needs about 0.2 m on that side. Simulated there, it would come out squashed against the box.

Move the rail, hooks, cap and both garments about 0.3 m toward the door, which is `+0.37` in local X on the `front` wall. That puts hook 1 at 1.52, hook 3 at 2.006 and hook 4 at 2.249. The distance is my estimate. A tape measurement from the corner to the first hook would settle it.

**2. Small wrinkles will not show.** The room has no live lights. All shading on the hoodie comes from the baked light map, which has about 13 mm per texel and is then smoothed. Aim for folds at least 4 cm wide. A normal map would do nothing on the hoodie, and a very dense mesh would only use up light map space.

## Puffer: build this first

It is quick, and the finished shape becomes something for the hoodie to rest against. Add this to `src/scene.js`:

```js
// Metres from the hook: +x toward the door, +y up, +z off the wall.
function quilted({
  length, rows, top, bottom, depth,
  lean = 0, sag = 0.05, puff = 0.006, fold = 0,
}) {
  const across = 48, down = rows * 6, w = across + 1,
    position = [], uv = [], index = [];
  for (let j = 0; j <= down; j++) {
    const v = j / down,
      open = Math.sin((Math.min(1, v * 1.25) * pi) / 2),
      half = top + (bottom - top) * open,
      swell = puff * Math.abs(Math.sin(pi * rows * v)) ** 0.6;
    for (let i = 0; i <= across; i++) {
      const a = (i / across) * 2 * pi, c = Math.cos(a), s = Math.sin(a),
        crease = s > 0 ? fold * open * Math.exp(-(((c + 0.25) / 0.16) ** 2)) : 0;
      position.push(
        lean * v + c * (half + swell),
        -length * v - sag * open * c * c,
        Math.max(0.004, depth * (0.55 + 0.45 * open) * (1 + s) + s * swell - crease),
      );
      uv.push(i / across, 1 - v);
    }
  }
  for (let j = 0; j < down; j++)
    for (let i = 0; i < across; i++) {
      const k = j * w + i;
      index.push(k, k + 1, k + w, k + 1, k + w + 1, k + w);
    }
  // Close the top, and the hem 3 cm up inside, so no back faces show.
  for (const [row, rise] of [[0, 0], [down, 0.03]]) {
    const k = row * w, centre = position.length / 3;
    position.push(lean * (row / down), rise - length * (row / down), depth);
    uv.push(0.5, 0.5);
    for (let i = 0; i < across; i++)
      index.push(centre, ...(row ? [k + i, k + i + 1] : [k + i + 1, k + i]));
  }
  return { position, uv, index };
}
function garment(parent, { position, uv, index }, c, x, y, z) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return obj(parent, g, c, x, y, z);
}
```

Replace the nine-row loop and the two arm boxes with:

```js
const peg = group(front, 2.006, 1.42, 0.03); // Hook 3, after the rail moves.
peg.scale.set(1 / sx, 1, 1 / sz); // Cancel the room grid, as the guitar does.
garment(peg, quilted({ length: 0.8, rows: 16, top: 0.04, bottom: 0.2, depth: 0.07, fold: 0.045 }), black, 0, 0, 0);
garment(peg, quilted({ length: 0.6, rows: 12, top: 0.03, bottom: 0.06, depth: 0.04, lean: -0.09, sag: 0.015 }), black, -0.07, -0.15, 0.05);
```

- `top`, `bottom` and `sag` control the outline. Tune those before `puff`.
- Keep `black`. It mirrors the room, which is what makes the rows readable on such a dark surface.
- For the jacket on hook 4, a smooth version (`puff: 0`) set slightly behind the puffer is enough. Most of it is hidden.

## Hoodie: simulate in Blender

Use Blender rather than writing a solver. The hood, body and sleeves press against each other, and handling that contact is the hard part. The settings are starting points, not tested values.

1. **Set up the space in metres.** Put the origin where hook 1 meets the wall. Do not use plan units, because the room squeezes X by 0.817 and Z by 0.901.
2. **Add the collision objects.** These are the wall, hook 1, the cardboard box, the console and the finished puffer. With the rail moved, the box edge is about 0.40 m from hook 1 on the side away from the door. The console top is at 0.51 m.
3. **Model a real hoodie, not a rectangle.** A pinned rectangle becomes a hanging towel. Build one joined mesh, with arms slightly away from the body:
   - body about 0.70 m long and 0.55 m wide laid flat, open at the hem
   - sleeves about 0.62 m long, narrowing to the cuff
   - hood about 0.35 m high
   - faces about 12–15 mm across
4. **Pin only the hood.** Pin a patch 6–8 cm wide at its crown, gathered on the hook. Leave everything else free.
5. **Run the cloth.** Start from the Cotton preset and raise bending stiffness until the folds are broad, since sweatshirt fleece is thicker than cotton. Make the ribbed hem and cuffs stiffer than the rest. Turn on self-collision at 3–5 mm. Run until it stops moving, probably 150–250 frames.
6. **Check the outline against 2334 before going further.** Look for a pinched top, the hood folded over the front, and sleeves hanging past the hem. If it is wrong, change the starting pose or the pin, not the fabric settings.
7. **Clean up.** Apply the simulation and keep the outer surface only. Close the hem and cuffs a few centimetres inside. Smooth away creases under 4 cm and reduce it to 3,000–4,000 vertices.
8. **Export plain data** to `src/garments/hoodie.json` as `position`, `uv` and `index`, with Y up and Z off the wall.

Then replace the maroon box:

```js
import hoodie from "./garments/hoodie.json";
const hook = group(front, 1.52, 1.42, 0); // The height must match the Blender origin.
hook.scale.set(1 / sx, 1, 1 / sz);
garment(hook, hoodie, "#5a3435", 0, 0, 0);
```

Use JSON rather than a glTF file. The scene lists its lit meshes as soon as it loads, and a model that arrives later would be missing from that list. Include `uv` even though the hoodie has no texture, because the light map loader reads it from every mesh.

**When to stop:** if two or three runs do not beat a simple hand-shaped hoodie in the TV view, use the hand-shaped one. The current hoodie is only about 40 × 250 pixels in that capture, and none of the other four presets show it.

## Finish and check

1. **Footprint.** Change `block(-1.49, 2.042, 0.94, 0.32)` to about `block(-1.81, 2.042, 1.1, 0.32)`. Keep both garments within 0.28 m of the wall so they stay inside it.
2. **Lighting proxy.** In `src/lighting.js`, move the matching box from X -1.49 to -1.81 and widen its half-width from 0.456 to 0.55.
3. **Tests.** For each garment, check that:
   - nothing goes through the wall, box or console
   - it touches its hook
   - it is under 0.12 m wide near the top
   - it is 0.36–0.46 m wide at its widest
   - it stays inside the footprint
4. **Bake.** Run `npm run bake` with `?samples=64` while adjusting, then a full bake at the end. This is required, because the old light map will not fit the new meshes. If it reports that the room does not fit the light map, reduce the garment meshes first.
5. **Look.** Run `npm test` and `npm run build`. Check all five presets, then walk up to the hooks, since the TV preset sees them from a distance.

## Order

Move the rail, build the puffer, do a preview bake, then simulate the hoodie. The first two steps fix a good part of the stiffness without a simulation, and they show how much detail survives the bake before you spend time in Blender.

If you still want the puffer simulated after that, simulate a plain, fairly stiff jacket shape for the hang, then add the quilted rows to the result. Do not try to get the rows from the solver.
