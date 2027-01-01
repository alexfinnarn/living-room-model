# Sofa quilt: good enough or refine?

**Recommendation: refine it, in one small pass on its shape. Leave the patchwork picture alone.**

The pattern already identifies the right quilt. The object under it doesn't look like fabric: it is a flat picture on a cream slab, and reads as a boxed board or a thin mattress. That shows in the Low view, where the quilt is near the centre of the frame.

## Where it shows

| View | Quilt in frame | Verdict |
| --- | --- | --- |
| Low (4) | About 2.5% of the image. The cream side alone is about a quarter of that | Clearly wrong |
| Entry (1) | About 1% | Pattern works, slab edge still visible |
| Guitar (2) | Cut off at the right edge, but close | Cream corner and lifted picture edge are obvious |
| TV (3), Hall (5) | Not visible | No effect |

Percentages are estimated from outlines on the captures.

## What is wrong, most important first

Compared with references 2329 and 2330, and calibration photos 2347 and 2350.

1. **Cream, straight-sided slab.** The real quilt is patchwork right over its folded edge, with a soft, uneven outline that follows the cushion. The model has a 7.5 cm cream box with square corners.
2. **The picture floats at its edges.** It is a flat plane extending past the flat part of the rounded box. By the dimensions in `scene.js`, the gap grows to about 18 mm at the front edge. This is the dark line between pattern and cream in Low and Guitar.
3. **The red part is too big and too separate.** In the photos it is a short, diamond-stitched, tapering fold at the quilt's right end, almost certainly the quilt's own backing. It looks like a quarter to a third of the patchwork's length. In the model it is a smooth slab showing 0.56 m beside 0.72 m of patchwork, or 78%.
4. **It sits too far left.** The real patchwork starts about at a cushion seam and covers one seat. The model's starts about 0.29 m left of the seam and straddles two seats.

**Related mistake:** the small patch in the sofa corner reuses the quilt picture. The real item is a different blanket, a crumpled tan, navy and grey diamond-pattern throw. It is only about 0.15% of Entry, so fix it in the same pass but keep it simple.

## What is already good enough

- **Pattern, colours and orientation.** The orange, green and red stars run left to right as in 2330. The crop is soft, but at these view distances the edges give the model away, not the resolution.
- **Overall depth and its place on the long side of the sofa.**

## The pass I would do

All in the sofa section of `src/scene.js`:

1. Replace the cream box and floating plane with one low, soft-edged mesh. Give it a slightly irregular outline, gentle height variation and a front edge that settles onto the cushion. Continue the patchwork over the sides.
2. Start it near the seam at plan X = -0.06. At about its present width it then covers one seat.
3. Replace the red slab with a short tapering fold, about 0.2 m long, tucked against the right end. Draw the diamond stitching into its texture.
4. Replace the corner patch with a simple low, rumpled shape in a tan, navy and grey diamond pattern.

**Put small detail in the texture, not the geometry.** The room has no live lights, and baked light resolves only about 13 mm per texel. A normal map would do essentially nothing on this matte cloth, and stitch-sized bumps would be lost. Model only the outline and broad folds.

**Stop when** Low and Guitar show no cream side, dark gap or ruler-straight edge, and the red reads as part of the quilt. Skip cloth simulation, individual stitches and a sharper photo crop unless a closer view is added.

## Cost and checks

- This needs a new light bake (about 85 seconds by the project's docs), then `npm test`, `npm run build` and a look at all five views.
- Bake after every shape change, even if the tests pass. The stale-light checks compare each mesh's bounds, colour and vertex count, so reshaping folds inside the same bounds can go unnoticed.
- If the new shapes stay within the sofa's outline, its collision footprint and lighting proxy need no change.

## Limits of this review

I used the supplied captures, photos and source. This copy has no build files, so I did not run the room, tests or a bake. Photo proportions are judged by eye, not measured. The real sofa also seems to have fewer, wider seats on the long side than the model's four. I would align the quilt to the model's seams and treat the sofa as a separate question.
