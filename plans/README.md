# Proposed next steps

> Baked light replaced the SDF masks on 30 December 2026. The shadow fix in plan 01 no longer affects the picture. Its browser checks are still worth doing, and plan 03 can now compare against baked light.

To improve the scene skills, start with [their experiments](04-refine-3d-scene.md). For SDF maintenance, start with the shadow test in plan 01. These are proposed changes, separate from the [current implementation](../docs/README.md).

| Order | Work | Completion signal |
| --- | --- | --- |
| 1 | [Shadow semantics and repeatable views](01-lighting-tests.md) | Blocked rays darken the receiver and browser checks detect a missing scene |
| 2 | [Geometry and calibration](02-calibration.md) | One placement drives the model, collision area and shadows for the post and TV |
| 3 | [Surface and lighting fidelity](03-fidelity.md) | Matched comparisons show what improved and how much it costs |
| 4 | [Test the scene skills](04-refine-3d-scene.md) | Each piece of advice is kept, changed or cut because of a recorded result |
| To discuss | [Starter kit](06-starter-kit.md) | A new project starts with a walkable box, an option, a model user and passing tests |
| Parked | [Room pilots](05-room-pilots.md) | Taken up again if finishing the room becomes the goal |

Additional measurements and photographs can be collected during step 1. Keep camera positions stable while comparing changes. When work lands, record the commit and evidence in the relevant plan and update the implementation docs. Hosting and a full SDF renderer are independent experiments.
