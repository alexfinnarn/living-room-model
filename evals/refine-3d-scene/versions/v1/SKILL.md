---
name: refine-3d-scene
description: Review a 3D blockout against reference views, choose which objects merit detail, and refine or evaluate procedural meshes, offline assets, materials, baked lighting and depth-based views through windows or doorways in an explorable scene. Use for staged fidelity work and asset tradeoffs.
---

# Refine a 3D scene

Work at the scale the viewer actually sees. Follow the project's units, asset permissions, build process and verification rules. Keep the project backlog and measurements outside this skill.

## Choose the pass

1. **Establish the blockout.** Find the coordinate system, parent transforms, reference dimensions, walkable space, supports, camera presets and lighting inputs. Separate measured facts, visible features and inferred geometry. With an existing scene, reuse its working approximations. Resolve scale and placement errors before sculpting detail.
2. **Review from the viewer's path.** Match a reference to a repeatable camera and capture the current result. Check a second angle or walk past the object. Rank gaps by visibility during ordinary use, effect on recognition or movement, evidence and effort. If the user picked an object, rank improvements within that object. Name one visible defect and how to tell when it is fixed.
3. **Choose a representation.** Consult [modeling choices](references/modeling.md) for alternatives, including when to leave an object alone. For a view through a fixed opening, use [depth-based view synthesis](references/view-synthesis.md) to compare parallax, geometry and handoff options. Decide separately how to make it and when to compute it. For review or planning requests, deliver a ranked recommendation, uncertainties and a testable next step. Stop before modifying scene assets.
4. **Run a focused experiment.** For implementation, preserve a reproducible baseline. Keep placement and dimensions shared between rough and refined versions. Change one cause at a time. Follow [modeling choices](references/modeling.md) for generation and integration. Rebuild dependent data including lightmaps when affected.
5. **Decide and hand off.** Use [comparison protocol](references/comparison.md) for matched views, movement checks, cost measurements and the decision record. Keep the simplest version that meets the visual goal and project constraints. Record an inconclusive result if evidence is missing. Suggest the next pass within scope.

When improving this skill, extract a transferable decision from a demonstrated failure or repeated task. Recheck it on a contrasting object where the right choice differs. Leave project names, local commands and measured timings in the project's own plan.
