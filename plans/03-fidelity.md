# 03 · Surface and lighting fidelity

## Compare small changes

1. **Sectional and rug.** Start with the Entry and Low views. Preserve the measured shell. Add cushion piping, vary compression and drape the quilt over the seat edge. Compensate for horizontal scaling on circular props. Check the rug from above.
2. **Materials.** Capture neutral, evenly lit swatches of flooring and upholstery. Set texture repeats using a measured plank or fabric feature. Compare lit and unlit copies of one print to identify highlights already present in the image. Avoid adding a second reflection over a baked highlight.
3. **Light.** Compare the corrected SDF masks with a version that has the lamp contribution disabled. Then test additional receiving surfaces on the console and side table. Only after that comparison, prototype indirect light on one wall. Keep light colour, exposure and camera fixed per comparison.
4. **Performance.** Measure time spent generating masks, first complete frame, median and 95th percentile moving-frame time, and bundle size. Compare the same path and resolution on a real device. Record hardware, browser and backend. If startup dominates, test caching masks keyed by geometry, dimensions, lamp and algorithm version. If movement dominates, profile draw calls before changing mask resolution.

## Decision rule

Save matched crops and timing results for each experiment. Retain changes that improve the target feature without breaking a measured dimension, causing a collision regression or introducing a visible defect in another preset. If lighting quality improves at a material cost, document the tradeoff and consider an optional quality setting. Do not assume software-rendered test timings predict laptop performance.
