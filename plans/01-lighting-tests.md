# 01 · Shadow semantics and repeatable views

Baseline at commit b2b4e13: both rays below returned zero shadow. Their starting clearances were approximately 0.171 m and 1.205 m respectively.
## First patch

- [ ] Add two deterministic rays to [the lighting tests](../tests/lighting.test.js). Use a synthetic lamp at (0.68, 0.44, −1.68) inside the sectional, with the sample at (0.68, 0.44, −1.0). Compare it with a clear horizontal ray from (0, 1.6, 0) to (0.5, 1.6, 0). Verify both sample origins are outside the field's solids.
- [ ] Assert that the blocked ray has greater shadow than the clear ray. Confirm the test fails before changing the implementation. A synthetic endpoint inside a box isolates the hit branch from camera placement.
- [ ] Define a single convention of zero for fully lit and one for blocked. Return one on a hit, keep the existing bounds test and add a grazing-ray case. Verify the mask composition still uses shadow amount.
- [ ] Check the floor by the cartons and the wall behind the TV. Review any overly dark patches where radial shadows and the contact mask overlap before adjusting weights.

## Browser baseline

- [ ] Add an injectable seed for random wood and fabric patterns. Expose a readiness signal after textures, renderer initialization and the first complete frame.
- [ ] Use Playwright to capture all five presets at a fixed viewport, pixel ratio and backend. Fail on page errors, missing images, a blank canvas or an invalid starting position. Check that a short walk changes the camera, that releasing keys stops it and that solid furniture stops further travel.
- [ ] Capture two runs before setting pixel tolerances. Record observed variation separately for WebGPU and WebGL. Deliberately hide the TV in a local test to verify that the comparison catches it.

**Done when** the direct-hit test distinguishes the old and corrected behaviour, the build passes and all five views pass a repeatable browser check. Keep browser snapshots separate from photographic accuracy comparisons.
