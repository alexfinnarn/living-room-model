# Proposed next steps

> Baked light replaced the SDF masks on 30 December 2026. The shadow fix in plan 01 is obsolete, and plan 03 can now compare against baked light.

To improve the scene skills, start with [their experiments](04-refine-3d-scene.md). For the room, start with the open boxes in plans 01 and 02. These are proposed changes, separate from the [current implementation](../docs/README.md).

| Order | Work | Status on 2 January 2027 | Completion signal |
| --- | --- | --- | --- |
| 1 | [Shadow semantics and repeatable views](01-lighting-tests.md) | Done but for the official pictures. Shadow part obsolete | Browser checks notice a missing object |
| 2 | [Geometry and calibration](02-calibration.md) | Placement done. Most measurements left | One placement drives the model and collision area for the post and TV |
| 3 | [Surface and lighting fidelity](03-fidelity.md) | Barely started | Matched comparisons show what improved and how much it costs |
| 4 | [Test the scene skills](04-refine-3d-scene.md) | Paused after round 3 | Each piece of advice is kept, changed or cut because of a recorded result |
| To discuss | [Starter kit](06-starter-kit.md) | Not agreed | A new project starts with a walkable box, an option, a model user and passing tests |
| Parked | [Room pilots](05-room-pilots.md) | Parked | Taken up again if finishing the room becomes the goal |

The cat ramp, playing as a person or the cat, and the phone controls were built outside this list.

Additional measurements and photographs can be collected at any time. Keep camera positions stable while comparing changes. When work lands, record the commit and evidence in the relevant plan and update the implementation docs. Hosting and a full SDF renderer are independent experiments.
