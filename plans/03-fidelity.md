# 03 · Surface and lighting fidelity

> Status on 2 January 2027: barely started. The quilt was reshaped and draped through [plan 04](04-refine-3d-scene.md) (ee18e83) and the sectional's layout was corrected (d059f02), but neither was a matched comparison under this plan. No comparison of materials, ceiling light or performance has been recorded.

## Compare small changes

1. **Sectional and rug.** Start with the Entry and Low views. Preserve the measured shell. Add cushion piping, vary compression and drape the quilt over the seat edge. Compensate for horizontal scaling on circular props. Check the rug from above.
2. **Materials.** Capture neutral, evenly lit swatches of flooring and upholstery. Set texture repeats using a measured plank or fabric feature. Compare lit and unlit copies of one print to identify highlights already present in the image. Avoid adding a second reflection over a baked highlight.
3. **Light.** Use the current [baked light](../docs/baking.md) as the baseline. Try one change to ceiling fill while keeping floor lamp power, exposure and camera fixed. Compare wall highlights, the antenna shadow and hall readability.
4. **Performance.** Follow the [comparison protocol](../.agents/skills/refine-3d-scene/references/comparison.md). Separate bake time, startup and moving frames. [Plan 04](04-refine-3d-scene.md) compares hand-shaped and simulated assets.

## Decision rule

Save matched crops and timing results for each experiment. Retain changes that improve the target feature without breaking a measured dimension, causing a collision regression or introducing a visible defect in another preset. If lighting quality improves at a material cost, document the tradeoff and consider an optional quality setting. Do not assume software-rendered test timings predict laptop performance.
