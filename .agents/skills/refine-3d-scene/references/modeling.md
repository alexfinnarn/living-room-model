# Choosing and integrating a representation

## Diagnose the visible gap

| Observation | First experiment | Escalate when |
| --- | --- | --- |
| Several objects look wrong together | Check camera field of view, axes, parent scale and shared lighting | A residual mismatch follows one object across views |
| Outline and support look right at normal distance | Keep the blockout | A closer view matters to the intended experience |
| The number or arrangement of parts is wrong | Rebuild it from plain shapes at the measured size | The corrected version still reads wrongly at normal distance |
| Padded or stuffed item, such as a cushion or duvet | Shape the outline and its stuffed rows directly. A thin-cloth solver loses the padding | The way it hangs is still wrong. Simulate a smooth shell, then add the rows |
| Static scene visible only through an opening | Compare a flat image with simple geometry | If lateral motion reveals important depth and geometry is costly, test [depth-based view synthesis](view-synthesis.md) |
| Repeating hard edges or consistent profiles | Parameterize primitives, sweep a profile or loft sections | The silhouette needs irregular local control |
| Stiff cloth or an implausible contact patch | Shape a few folds by hand or displace a subdivided surface | Gravity, pinning and multiple supports determine the folds |
| Flat surface with a convincing outline | Adjust material response under the actual lighting, then test a small texture sample | Relief affects silhouette, parallax or cast shadows |
| Distinctive print, scuff or irregular organic shape | Use approved imagery or an authored mesh for identifying details | Missing views leave important shapes ambiguous. Label guesses and identify useful evidence |

Check whether the renderer actually uses the channel you plan to vary. A diffuse lightmap alone carries no directional lighting for a normal map. Test under the available reflections or direct lights. Watch for photo textures with shadows or glare already present.

To take a pattern from a photo, use `scene straighten`. It corrects the angle and a gentle curve, and can even out light from one side. For a whole wall seen at an angle, `scene flatten` gives a picture that is also to scale. Check that the project may use the photo first.

**Find the smallest detail that can show.** Anything narrower than about three light map pixels, or three screen pixels at the closest approach, will not read as a shape. Smoothing after a bake pushes that higher. With 13 mm light map pixels, plan folds of 4 to 5 cm and leave stitches to the texture. `scene share` prints this limit for each view.

## Choose when to compute

- **Runtime construction** suits cheap, reusable shapes and textures, especially while editing. Cache repeated geometry by parameters. Seed randomness when matching comparisons or baking derived data.
- **Offline generation** suits expensive, static operations such as cloth settling, remeshing and texture synthesis. Keep the editable source, parameters, units, seed where applicable, tool versions and a regeneration command. Export only what the consumer needs. Compare encoded size and decode cost before adopting a format.
- **Per-frame evaluation** suits behavior that must respond to the viewer or interaction. A mathematical surface can also be sampled into a static mesh. Direct ray marching pays for repeated evaluations across visible pixels.
- Equivalent loaded and generated meshes usually have similar drawing costs. Measure draw calls, material splits and vertices after import and lightmap unwrapping. Shared source geometry can become unique per instance.

## Two useful experiments

**Lofted footwear.** Define an axis from heel to toe. Place transverse rings at the heel, arch, ball and toe with consistent vertex counts and winding. Vary width, height and lateral offset. Connect corresponding vertices, cap the sole and form a recessed opening. Check a side profile and top view before adding laces. Mirror with corrected winding and normals. Reuse the result across placements and vary materials. A repeated primitive may already cost more triangles than a shaped profile.

**Hanging cloth.** Compare the outline with the photo first. A garment hung by its hood or collar is narrow at the hook and widens below, and a simulation that starts from a rectangle will look like a towel. Work in physical units. Start with a coarse garment, pin the collar at its support and add simple collision surfaces for the wall and neighboring objects. Settle under gravity with fixed steps. Inspect sleeve separation, intersections and unsupported islands. Freeze the pose, simplify away invisible detail and preserve the outline, normals and texture coordinates. If the solver is unavailable or produces unstable folds, test a directly shaped drape and label the technique accurately.

## Choose a tool for cloth

| Situation | Use |
| --- | --- |
| Clothing on a hook, or one sheet settling on simple shapes | `scene cloth`, which cuts a flat pattern, sews two layers and lets it hang or fall. Needs nothing installed |
| Thick or stuffed clothing, or cloth against a detailed object | Blender. Settling can be slow, so prove a coarse version first |
| Two or three broad dips, padding or quilting | Shape it directly. A solver adds effort without a visible gain |

Start any simulation coarse. Stop and change method if a coarse version is still moving after a few minutes, because a finer one will be worse. In one run a hanging garment never settled in Blender, and settled in under a minute with the solver behind `scene cloth`.

Before a light bake, look at the cloth with a one-sided material. A two-sided one hides triangles that face inward, and those bake dark.

Check for Blender with `blender --version`, or look for the app. If it is missing, ask before installing it, or use one of the other methods and say which.

To keep a Blender result repeatable:

1. Start from a copy of [drape-cloth.py](../scripts/drape-cloth.py), which drops a sheet on a box and saves it for Three.js. Run it unchanged first to check the installation.
2. Keep one script in the project, print progress from it, and run it with `scene blender`, which has a time limit and fails when the script does. Blender alone reports success even if the script crashed. Record the Blender version, because cloth settings and defaults change.
3. Pin with a vertex group, add the wall and neighbours as collision objects, and turn on self-collision for anything with sleeves or folds. If layers pass through each other, raise the self-collision distance first, then the quality.
4. Step through the frames in order and measure how far the typical point moves every 25 frames. Export once that is under half a millimetre. A fixed frame count can save cloth that is still moving. Blender counts Z as up, so convert the axes.
5. Reduce the mesh, then check its size, contact and overlaps in the real scene.

If cloth will not come to rest, raise the quality before the damping or the frame count. In one test with Blender 5.2.1, a 1 m sheet with 3,721 points was still jittering after 300 frames at quality 8 and settled by frame 150 at quality 20. More internal damping made it worse. The cloth and the object each add their own collision distance, so two settings of 2 mm leave a gap of about 4 mm.

## Light curved cloth

Tools that unwrap a surface for a light map start a new piece wherever it turns too far. Folded cloth can end up in hundreds, each lit slightly differently. This shows as specks, jagged patches or visible joins, and more light samples will not fix it.

1. **Count the pieces** before a full bake. One connected sheet should give a handful. `scene help pieces` shows how, for the Three.js unwrapper.
2. **Soften creases** too narrow to show at the [smallest visible detail](#diagnose-the-visible-gap). They add pieces and nothing the viewer can see. Put stitches in the texture.
3. **Unwrap the cloth flat.** Use the shape each panel had before it was folded or simulated, then put the folds back. `unwrapFlat` in the same file does this, and `scene cloth` saves the flat shape it needs. A flat panel has little stretch, so detail stays even.
4. **Check for overlaps** if dark flecks remain with few pieces. Two layers almost touching, or one folding through itself, look much the same. Separate them by a few millimetres.

Blending light across the joins after the bake also hides them. Leave it until last, because it changes the bake for everyone and softens real shadows.

## Integrate without breaking the scene

1. Keep one placement definition with a pivot, orientation, unit conversion, support and clearance. Test world-space bounds after parent transforms. Avoid applying physical scale twice.
2. Keep a rough variant accessible for layout edits. Select the same variant for tests, scene export, lighting and display. Each topology needs compatible baked data. For rapid layout use a clearly identified unbaked preview if supported.
3. Finish loading meshes and textures before traversal, baking or reflection capture. Verify normals, UV channels, triangle indices, material assignments, texture orientation and loader compatibility in the delivered build.
4. Rebuild simplified collisions or lighting proxies where needed. Preserve intentional walk-through props. Detailed folds rarely make useful collision geometry.
5. Invalidate derived assets when their inputs change. For cached geometry include generator inputs and version. For baked light include actual geometry, transforms, surface appearance, emitters and bake settings. Identical bounds can hide a different silhouette.
