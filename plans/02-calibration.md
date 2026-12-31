# 02 · Geometry and calibration

## Reduce placement drift

- [ ] Start with the scratching post in the [editing example](../docs/editing.md). Give it a named record with one world anchor, base dimensions, column dimensions and material choices. Derive both SDF boxes and the footprint from that record. Keep the renderer and distance functions independently testable.
- [ ] Test a 10 cm move. Verify the rendered centre, collision boundary and shadow centre move the same physical amount. Restore the original position.
- [ ] Repeat with the TV as a wall-mounted coordinate example. Check the visible rectangle after world transforms, its diagonal, the estimated bezel and its proximity to the console. Keep the console as a separate collider.
- [ ] Move horizontal edge falloff calculations into metres. Check equal physical offsets on the two axes and preserve the known guitar scale length.

## Improve the reconstruction

Confirm which wall measures 164 inches before revising the axes. Then measure the two window widths, sill heights, distances from a common corner, both sectional runs, seat depth and the ceiling tile module. Record the measuring endpoints, units and uncertainty. Prioritize the window and sofa corner visible in the Entry view.

For each comparison, mark stable landmarks such as wall intersections and window trim. Fit the camera before moving the furniture. Record the camera pose, field of view and source image. Reserve at least one new viewpoint for validation. The nine existing photos already informed the model.

**Done when** the two pilot objects share placement data across systems, measured dimensions have explicit tests, every preset starts in free space and the held-out view has a documented before/after landmark error. Report residual differences rather than silently changing measured dimensions to fit one photograph.
