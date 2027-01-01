# Depth-based view synthesis through an opening

Use this for a static scene seen through a bounded window or doorway. Capture color and depth from several positions, then reconstruct what each ray through the opening should see as the viewer moves. This bakes appearance from specific directions. A lightmap instead stores illumination on geometry.

## Decide whether to try it

- Trace the reachable eye positions, including height changes and oblique views. How large is the visible opening in pixels? Does lateral movement reveal a foreground edge moving against a background? If little changes, try one image first.
- Keep the frame, nearby occluders, interactive objects and traversable surfaces as geometry. Compare against rendering the distant scene directly with ordinary visibility culling. A few walls can be cheaper than many shader samples per pixel.
- Use a fixed opening where coverage is predictable. If the camera can cross it, plan a transition to geometry, or place the reconstruction farther away at a second opening. The images alone cannot support collision or reveal arbitrary unseen surfaces.

## Build a reproducible capture

Start with a synthetic scene containing a near occluder, a distant patterned surface and a visible floor contact. Reserve off-grid camera poses for validation. For photographs, require calibrated poses, matching depth in a common scale and aligned exposure. Mark missing surfaces unknown. A single picture cannot supply the hidden views.

Define a local plane with width W, height H and positive depth into the scene. Use normalized coordinates u increasing right and down from the top left. Render off-axis views through the **same physical rectangle** from a grid of eye positions a distance D in front of it. Store the grid coordinates, orientation, scale, depth range, resolution and color encoding alongside the images. Choose the grid from actual viewing rays. A 5 × 5 grid is a trial setting.

Store aligned color and first-hit axial depth in metres from the plane. Convert camera depth into this space before packing. Keep depth linear during sampling, mark misses explicitly and prevent filtering across tile edges. Capture only what belongs behind the opening. Exclude the live foreground and the reconstruction surface itself. Maintain a consistent exposure and apply display tone mapping once.

## Reconstruct and test

For a rectangular grid at common D, let c = (0.5, 0.5) and let k = (0, 0) be the middle capture, with the others spaced evenly on both sides, such as −0.4 to 0.4. Put each capture eye at (c − k, −D) in normalized lateral coordinates. Numbering k from zero at one corner would shift every camera off centre. For a live ray crossing u, let r be its right/down displacement per metre of axial travel divided componentwise by (W, H).

1. Compute a = D r − (u − c). Bracket a along both grid axes and use the four neighbors with bilinear weights. Detect unsupported rays outside coverage.
2. At candidate depth z, project into each tile at q = u + (a − k) z / (D + z). Ignore coordinates outside that tile and invalid depths. Test that q = u at z = 0 and at every depth when a = k.
3. Search from the plane to the scene bound. A valid source seeing beyond z indicates free space. Find the first transition where the maximum valid sampled depth minus z becomes nonpositive. Refine the bracket by bisection. Treat missing observations as unknown. Try 48 steps and six refinements as a starting comparison, then check thin features for missed hits.
4. Blend colors using both angular weights and agreement with the hit depth. Reject foreground samples hiding that point. Normalize surviving weights. Use a tested fallback image or geometry when coverage fails. Inspect holes, double edges and popping while crossing grid boundaries.
5. Replay capture poses, then compare held-out positions against direct renders. Check near and far feature alignment, revealed surfaces, depth ordering and frame edges. A matching center view alone cannot establish parallax.

## Transition and costs

If approaching a doorway, prepare the destination geometry while the preview still has coverage. Switch in a region where both agree on perspective, occlusion and lighting. Use different approach and retreat thresholds to prevent flicker. Keep collision independent of the visual switch. Test fast approaches, reversals, delayed or failed loads and views back through the opening. Keep a simple geometric fallback available.

The hit search costs work on every visible pixel, so plain geometry often wins for a small or simple view. Build that version first. A photo taken from one place cannot fill the grid. Use the [comparison protocol](comparison.md). Track visible pixel coverage, depth samples, decoded texture memory including mipmaps, peak memory during overlap, delivered bytes and moving-frame times. Embedded assets can defer decoding while still increasing initial download. Check compression and fallback support on each target backend. Add distance-field skipping only if profiling identifies the depth search as a bottleneck and held-out tests still pass.
