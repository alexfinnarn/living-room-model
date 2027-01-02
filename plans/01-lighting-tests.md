# 01 · Shadow semantics and repeatable views

> Status on 2 January 2027: the shadow patch is obsolete. The browser baseline is built. The official pictures still have to be drawn on GitHub, which is the one open box.

Baseline at commit b2b4e13: both rays below returned zero shadow. Their starting clearances were approximately 0.171 m and 1.205 m respectively.

## First patch · obsolete

Baked light replaced the masks in e18ba86, and 7dea25a removed `src/lighting.js` and `tests/lighting.test.js`. These steps are kept as a record and need no work.

- Add two deterministic rays to the lighting tests. Use a synthetic lamp at (0.68, 0.44, −1.68) inside the sectional, with the sample at (0.68, 0.44, −1.0). Compare it with a clear horizontal ray from (0, 1.6, 0) to (0.5, 1.6, 0). Verify both sample origins are outside the field's solids.
- Assert that the blocked ray has greater shadow than the clear ray. Confirm the test fails before changing the implementation. A synthetic endpoint inside a box isolates the hit branch from camera placement.
- Define a single convention of zero for fully lit and one for blocked. Return one on a hit, keep the existing bounds test and add a grazing-ray case. Verify the mask composition still uses shadow amount.
- Check the floor by the cartons and the wall behind the TV. Review any overly dark patches where radial shadows and the contact mask overlap before adjusting weights.

## Browser baseline

[tests/browser.js](../tests/browser.js) runs on every pull request and push to main. It was added in 7dea25a, and drives Chrome directly. [tests/views.spec.js](../tests/views.spec.js) compares pictures and uses Playwright.

- [x] Seed the random wood and fabric patterns (7dea25a, [random.js](../src/scene/random.js)).
- [x] Signal when the room is ready. The page removes its `<output>` message after startup, and the test waits for that.
- [x] Capture all five presets at a fixed viewport and pixel ratio. Fail on page errors or a blank canvas, and check that the views differ from each other.
- [x] Check that a short walk changes the camera and that releasing keys stops it.
- [x] Check that every preset starts in free space and can be reached on foot (e18ba86, [lightmap.test.js](../tests/lightmap.test.js)).
- [x] Check that the couch stops a person (4f333d2, [play.test.js](../tests/play.test.js)). This runs without a browser, on the shapes the page uses.
- [x] Check in the browser that furniture stops the plain viewer, which uses footprints instead of those shapes. It walks into the media stand, and fails if the stand's footprint is removed.
- [x] Fail when an image does not load. The page reports it as an error, which both browser tests treat as a failure.
- [x] Fix the backend for captures. The page writes it on the canvas. `views.spec.js` asks for one and checks it, and `browser.js` reports it.
- [x] Capture repeated runs before setting pixel tolerances, then compare each view with a saved picture. See the table below.
- [x] Hide the TV to verify that the comparison catches it. This is now a test of its own, so it keeps being checked.
- [ ] Commit the official pictures, drawn on GitHub, to `tests/views`. Then see how much they vary between its machines and adjust the limit if needed.

### How much pictures vary

Measured on 2 January 2027 on one Mac with the Chromium that Playwright 1.66.1 installs, at 1280 × 800. Each number is the most pixels that differed in any of the five views, out of 1,024,000. The threshold is Playwright's color tolerance for one pixel.

| Compared with the same view | At 0.2, the default | At 0.01, used here |
| --- | --- | --- |
| Drawn again, WebGL, three runs | 0 | 0 |
| Drawn again, WebGPU, three runs | 0 | 0 |
| WebGPU against WebGL | 89 | 13,482 |
| TV hidden | 8,759 | 45,341 |
| Coat hook rail moved up 1 cm | 26 | 715 |
| One wood color slightly darker | 0 | 18,811 |
| Whole room 10% brighter | 0 | 815,017 |
| Whole room 2% brighter | 0 | 0 |

So the test allows 100 pixels at 0.01. It notices everything here except the 2% change, and each backend needs its own pictures. With no tolerance at all, up to 1,386 pixels differ between identical runs.

**Done when** the build passes and all five views pass a repeatable comparison that notices a missing object. Keep browser snapshots separate from photographic accuracy comparisons.
