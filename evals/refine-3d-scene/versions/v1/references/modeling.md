# Choosing and integrating a representation

## Diagnose the visible gap

| Observation | First experiment | Escalate when |
| --- | --- | --- |
| Several objects look wrong together | Check camera field of view, axes, parent scale and shared lighting | A residual mismatch follows one object across views |
| Outline and support look right at normal distance | Keep the blockout | A closer view matters to the intended experience |
| Static scene visible only through an opening | Compare a flat image with simple geometry | If lateral motion reveals important depth and geometry is costly, test [depth-based view synthesis](view-synthesis.md) |
| Repeating hard edges or consistent profiles | Parameterize primitives, sweep a profile or loft sections | The silhouette needs irregular local control |
| Stiff cloth or an implausible contact patch | Shape a few folds by hand or displace a subdivided surface | Gravity, pinning and multiple supports determine the folds |
| Flat surface with a convincing outline | Adjust material response under the actual lighting, then test a small texture sample | Relief affects silhouette, parallax or cast shadows |
| Distinctive print, scuff or irregular organic shape | Use approved imagery or an authored mesh for identifying details | Missing views leave important shapes ambiguous. Label guesses and identify useful evidence |

Check whether the renderer actually uses the channel you plan to vary. A diffuse lightmap alone carries no directional lighting for a normal map. Test under the available reflections or direct lights. Watch for photo textures with shadows or glare already present.

## Choose when to compute

- **Runtime construction** suits cheap, reusable shapes and textures, especially while editing. Cache repeated geometry by parameters. Seed randomness when matching comparisons or baking derived data.
- **Offline generation** suits expensive, static operations such as cloth settling, remeshing and texture synthesis. Keep the editable source, parameters, units, seed where applicable, tool versions and a regeneration command. Export only what the consumer needs. Compare encoded size and decode cost before adopting a format.
- **Per-frame evaluation** suits behavior that must respond to the viewer or interaction. A mathematical surface can also be sampled into a static mesh. Direct ray marching pays for repeated evaluations across visible pixels.
- Equivalent loaded and generated meshes usually have similar drawing costs. Measure draw calls, material splits and vertices after import and lightmap unwrapping. Shared source geometry can become unique per instance.

## Two useful experiments

**Lofted footwear.** Define an axis from heel to toe. Place transverse rings at the heel, arch, ball and toe with consistent vertex counts and winding. Vary width, height and lateral offset. Connect corresponding vertices, cap the sole and form a recessed opening. Check a side profile and top view before adding laces. Mirror with corrected winding and normals. Reuse the result across placements and vary materials. A repeated primitive may already cost more triangles than a shaped profile.

**Hanging cloth.** Work in physical units. Start with a coarse garment, pin the collar at its support and add simple collision surfaces for the wall and neighboring objects. Settle under gravity with fixed steps. Inspect sleeve separation, intersections and unsupported islands. Freeze the pose, simplify away invisible detail and preserve the outline, normals and texture coordinates. If the solver is unavailable or produces unstable folds, test a directly shaped drape and label the technique accurately.

## Integrate without breaking the scene

1. Keep one placement definition with a pivot, orientation, unit conversion, support and clearance. Test world-space bounds after parent transforms. Avoid applying physical scale twice.
2. Keep a rough variant accessible for layout edits. Select the same variant for tests, scene export, lighting and display. Each topology needs compatible baked data. For rapid layout use a clearly identified unbaked preview if supported.
3. Finish loading meshes and textures before traversal, baking or reflection capture. Verify normals, UV channels, triangle indices, material assignments, texture orientation and loader compatibility in the delivered build.
4. Rebuild simplified collisions or lighting proxies where needed. Preserve intentional walk-through props. Detailed folds rarely make useful collision geometry.
5. Invalidate derived assets when their inputs change. For cached geometry include generator inputs and version. For baked light include actual geometry, transforms, surface appearance, emitters and bake settings. Identical bounds can hide a different silhouette.
