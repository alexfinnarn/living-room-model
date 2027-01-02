# 01 · Shadow semantics and repeatable views

> Status on 2 January 2027: the shadow patch is obsolete. Most of the browser baseline is in place, and the open boxes below are what is left.

Baseline at commit b2b4e13: both rays below returned zero shadow. Their starting clearances were approximately 0.171 m and 1.205 m respectively.

## First patch · obsolete

Baked light replaced the masks in e18ba86, and 7dea25a removed `src/lighting.js` and `tests/lighting.test.js`. These steps are kept as a record and need no work.

- Add two deterministic rays to the lighting tests. Use a synthetic lamp at (0.68, 0.44, −1.68) inside the sectional, with the sample at (0.68, 0.44, −1.0). Compare it with a clear horizontal ray from (0, 1.6, 0) to (0.5, 1.6, 0). Verify both sample origins are outside the field's solids.
- Assert that the blocked ray has greater shadow than the clear ray. Confirm the test fails before changing the implementation. A synthetic endpoint inside a box isolates the hit branch from camera placement.
- Define a single convention of zero for fully lit and one for blocked. Return one on a hit, keep the existing bounds test and add a grazing-ray case. Verify the mask composition still uses shadow amount.
- Check the floor by the cartons and the wall behind the TV. Review any overly dark patches where radial shadows and the contact mask overlap before adjusting weights.

## Browser baseline

[tests/browser.js](../tests/browser.js) runs on every pull request and push to main. It was added in 7dea25a, and drives Chrome directly instead of through Playwright.

- [x] Seed the random wood and fabric patterns (7dea25a, [random.js](../src/scene/random.js)).
- [x] Signal when the room is ready. The page removes its `<output>` message after startup, and the test waits for that.
- [x] Capture all five presets at a fixed viewport and pixel ratio. Fail on page errors or a blank canvas, and check that the views differ from each other.
- [x] Check that a short walk changes the camera and that releasing keys stops it.
- [x] Check that every preset starts in free space and can be reached on foot (e18ba86, [lightmap.test.js](../tests/lightmap.test.js)).
- [x] Check that the couch stops a person (4f333d2, [play.test.js](../tests/play.test.js)). This runs without a browser, on the shapes the page uses.
- [x] Check in the browser that furniture stops the plain viewer, which uses footprints instead of those shapes. It walks into the media stand, and fails if the stand's footprint is removed.
- [ ] Fail when an image does not load.
- [ ] Fix the backend for captures, or report which one ran.
- [ ] Capture two runs before setting pixel tolerances, then compare each view with a saved picture. Record observed variation separately for WebGPU and WebGL.
- [ ] Deliberately hide the TV in a local test to verify that the comparison catches it.

**Done when** the build passes and all five views pass a repeatable comparison that notices a missing object. Keep browser snapshots separate from photographic accuracy comparisons.
