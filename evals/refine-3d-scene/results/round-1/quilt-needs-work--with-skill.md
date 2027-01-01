# Is the sofa quilt good enough?

**No. It is worth one modest pass on its shape and edges, and nothing more elaborate.** The pattern already makes it recognisable. The problem is that it looks like a printed board with a cream rim, and that is visible at ordinary viewing distance. Cloth simulation, a sharper texture and a normal map are not worth doing.

## What is wrong

Compare `captures/low.png` with `references/2330.webp` and `references/calibration/2347-…jpg`.

| | Real quilt | Model |
| --- | --- | --- |
| Edge | Soft, uneven, patterned to the border, with red backing showing underneath | Straight cream side about 6 cm tall. No photo shows a cream side |
| Top | Puffy, with shallow dips and stitched lines | Perfectly flat sheet |
| Contact | Settles onto the cushion and follows its front edge | Rigid slab bridging a cushion seam, with a dark gap below its front edge |

The cause is in `src/scene.js` lines 355–356. The quilt is a cream rounded box with a flat picture laid on top. The picture extends past the flat part of the box, so its front edge hangs about 15 mm above the curve below. That probably explains the dark line that makes it look like a book cover.

## How much it shows

| View | Quilt |
| --- | --- |
| Low | Fully visible, about 350 px wide. The cream front is roughly a third of its visible area |
| Entry | Fully visible, about 195 px wide. The cream front is roughly a quarter |
| Guitar | Partly visible at the right edge, cream rim included |
| TV, Hall | Not visible |

The ottoman, table and cartons keep a walking viewer about 0.8 m away horizontally, so finer detail than the presets show has limited value. Areas and distance are calculated from the scene's coordinates, not measured in a running build.

## What to do, in order

1. **Fix the edge and outline.** Replace the box and picture with one gently uneven, subdivided mesh. Continue the print over the rounded edge, thin and soften the border, and let the front follow the cushion. This is the main gain.
2. **Turn the red slab into the quilt's folded end.** The red looks like the quilt's own backing: 2347 shows the same red under the near edge. The model shows about 56 cm of flat red, while the photos show a much narrower, slanted fold.
3. **Correct the second "quilt" on the short sofa (line 361).** The photos show a different blanket there, in navy, tan and grey argyle. The model reuses the quilt picture on a flat sheet about 19 mm above the cushion. It is small on screen, so do this only as a cheap follow-up.

### Leave alone

- **Cloth simulation.** The quilt is folded and lying flat. A hand-shaped surface should be enough.
- **Texture resolution.** The 480 × 334 picture is soft, but adequate at these distances. The photos offer no clearly better source.
- **Normal map.** The running room has no direct lights, only a baked diffuse light map, so it would add almost nothing. The bake also loses shadows finer than about 13 mm. Keep stitching in the picture and put only broad dips in the mesh.
- **Collision footprint and SDF proxy.** The quilt stays within the sofa's simplified shape.

## Next step: a test that could prove this wrong

Compare three versions with the same quilt position, overall size, picture and cameras. Leave the red slab and second blanket unchanged. Bake each version separately.

- **Baseline:** the current quilt.
- **A, quick fix:** colour the box dark red and shrink the picture to fit its flat top (about 0.81 × 0.59 plan units). Only constants change.
- **B, shaped:** the single mesh from item 1, with fixed values or a fixed random seed.

Judge the full Low and Entry frames before looking at crops, then check Guitar and the closest walkable spot near the cartons with the camera lowered.

**It is fixed when** no cream rim or dark line shows, the outline no longer looks like a rectangle, and the quilt rests on the cushion without a visible gap.

**Decision:** if A looks as good as B in the full frames, keep A and stop. I expect B to win, because A is still a board. If B does not clearly win, more detail will not help either.

For the version kept:

- Do a full 640-sample bake, then run `npm test` and `npm run build`, and inspect all five views.
- Add a test that samples points around the quilt's edge and checks the gap to whatever is below. The current floating test accepts any contact, so it can miss a raised edge.
- Record triangle count and built file size. The current box and picture use about 590 triangles.

## Uncertainties

- **Check the sofa first if you plan to change it.** The photos show three back cushions on the long side; the model has four. In the photos the quilt's left end sits near a seam, while in the model it extends about 29 cm past one. Correcting the sofa would change where the quilt bends, so do that before shaping it. The A/B test can still run on the current sofa.
- The quilt's real size and thickness are unmeasured. Its length, depth and folded thickness would settle both.
- The quilt may have been moved between the evening and daytime photos. Use 2330 as the shape target and 2347 to understand the folds and backing.
- This review used the captures, photos and source. This copy has no `package.json` or build files, so I did not run the room, the tests or any candidate.
