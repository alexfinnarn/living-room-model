# Compare a refinement

## Establish evidence

State the defect, target view and success condition before changing the object. Use the same viewport, pixel ratio, camera pose, exposure, backend, texture seed and lighting settings for the baseline and candidate where possible. Record unavoidable differences. Regenerate lighting for each geometry variant. Keep preview bakes separate from final evidence.

Set up `look.json` once, as `scene help shoot` shows, and use it for every picture and walk. Use `scene wait` for light bakes. Save its settings beside your notes, so that the same views can be taken again.

Compare a full frame for visibility and a matched crop for diagnosis. When a photo is the target, render from the camera that [the photo was taken from](evidence.md) and lay one outline over the other. Vision models often miss small differences between two separate pictures. Inspect another angle, nearby supports and the shadow left at the old location. Check all required views after the final build. Approach from both sides, slide along the boundary and try the lowest allowed camera. Check where each walk ended. One that started before the page was ready, turned the wrong way or stopped at something else proves nothing about the object. Verify controls, reachability and intended pass-through behavior. Do not rely on a number alone. A passing size or contact check can measure the wrong thing, so look at the same spot in a render. Add tests for the invariant most likely to break, such as support height, orientation or clearance.

When it is hard to say which of two versions is closer, ask someone who did not make either, without saying which is newer. Render both in the same finished scene, because a richer background wins on its own. Show the photo with the two renders and have the judge list the differences before choosing the closer one or a tie. Repeat with the renders swapped. A choice that changes with the order is a tie. Add a pair of identical renders to see how often the judge invents a winner.

## Measure the relevant costs independently

| Question | Evidence |
| --- | --- |
| How expensive is iteration? | Time generation, baking and packaging separately. Note cache hits |
| What must be delivered? | Compare actual distributable bytes, including embedded encoding or external assets and decoders. Report transferred bytes separately if measured |
| How long does the viewer wait? | Measure from navigation through construction, asset readiness, reflection capture, first render submission and usable controls. Distinguish submission from presentation. Overlapping intervals cannot be added |
| Is movement smooth? | Replay the same path and resolution. Report median and p95 moving frame intervals, stalls and draw calls. Exclude idle frames for on-demand rendering |
| Does it fit in memory? | Check decoded texture dimensions, format, mip levels and duplicated vertex buffers. Compressed file size is a poor proxy for GPU memory |

For comparisons alternate variants, report run count and spread, separate cold and warm runs and identify device, browser, backend and local or hosted delivery. Treat small differences inside run-to-run variation as inconclusive. Prioritize costs that matter to the user. When longer startup is acceptable, show real stages, allow the indicator to paint before heavy work, and provide a failure state. Use percentages only for measurable progress.

## Record one decision

- **Target and evidence** — object, observed gap, camera or path, known dimensions and assumptions.
- **Experiment** — baseline and candidate, source parameters, regeneration steps and what stayed fixed.
- **Checks** — visual result at ordinary scale, alternate angle, support, movement, tests and remaining unknowns.
- **Cost** — measured deltas with conditions and unmeasured items.
- **Decision** — keep, revise or defer, reasoning, next useful experiment and where to find permitted artifacts.

Set a limit on rounds before starting, and keep the best attempt rather than the last. More rounds help only when each one responds to something seen in the previous render.

If the only visible gain requires an extreme crop, revisit priority. If a valuable detail causes a regression, isolate the cause before introducing a second quality mode or a new asset pipeline.
