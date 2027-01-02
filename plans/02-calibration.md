# 02 · Geometry and calibration

> Status on 2 January 2027: the scratching post and the TV each have one record, and tests check both. The guitar's scale test and most of the measurements are left.

## Reduce placement drift

Baked light replaced the distance fields, so the shadow follows the visible mesh after a bake. Only the model and the collision area still need to share a placement.

- [x] Give the scratching post a named record with its position and sizes, and derive the model and the footprint from it (ee18e83, `scratchingPost` in [dimensions.js](../src/dimensions.js)). Its materials stay with the builder.
- [x] Do the same for the ottoman, coffee table and media stand.
- [x] Test a 10 cm move along each axis. The model, its footprint and the place where a viewer stops all move by the same amount, and nothing else moves ([placement.test.js](../tests/placement.test.js)). The move is made in a copy of the scene, so the post stays where it is.
- [x] Give the TV a record too (`tv` in dimensions.js). The same test checks the visible rectangle after world transforms, its diagonal, the estimated bezel and its gap above the stand, and that the stand is the only collider there. The neck's height and the metal foot still have their own numbers in [media-wall.js](../src/scene/media-wall.js).
- [ ] Test the guitar's 643 mm scale length, which is only a comment in [entry.js](../src/scene/entry.js).

Moving the edge falloff into metres is obsolete, because the masks it belonged to are gone.

## Improve the reconstruction

- [x] Record where the sectional and the end table end along the window wall, and the gap behind the sectional (d059f02).
- [ ] Measure the two window widths, sill heights, distances from a common corner, the other sectional run, seat depth and the ceiling tile module.
- [ ] Compare against a held-out view and document the landmark error before and after.

The README gives 164 inches as the width along the TV and sectional walls. Confirm that before revising the axes. Record the measuring endpoints, units and uncertainty. Prioritize the window and sofa corner visible in the Entry view.

For each comparison, mark stable landmarks such as wall intersections and window trim. Fit the camera before moving the furniture. Record the camera pose, field of view and source image. Reserve at least one new viewpoint for validation. The nine existing photos already informed the model.

**Done when** the two pilot objects share placement data across systems, measured dimensions have explicit tests and the held-out view has a documented before/after landmark error. Report residual differences rather than silently changing measured dimensions to fit one photograph.
