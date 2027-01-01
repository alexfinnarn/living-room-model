# Research notes

Checked 31 December 2026. Look again before relying on a tool's version, licence or platform support. "Partly read" means that some details came from an automatic summary of a long page.

## Findings behind the advice

| Advice | Source | Strength |
| --- | --- | --- |
| Write, render, compare, revise, and look from other viewpoints while checking | [VIGA](https://arxiv.org/html/2601.11109v2), partly read | Beat a version without memory on its benchmarks. No test of each part separately |
| Settle shape before materials, then layout, then light, with a limit on rounds. Early mistakes can lock in | [SEIG](https://arxiv.org/html/2606.02580), partly read | Better than VIGA on most measures, on few scenes. The order itself was not tested separately |
| Use several views to place furniture | [SceneActBench](https://arxiv.org/pdf/2607.22393), partly read | Helped 9 of 11 setups. More interaction by itself did not go with better scores |
| Check a measurement against the picture as well | [BlenderWorld](https://arxiv.org/pdf/2610.23986), partly read | Recorded cases of a check passing while the object was visibly wrong |
| Place supports before what they hold, treat visible extent as a minimum size, then remove gaps and overlaps | [Unravel](https://arxiv.org/html/2610.16146), partly read | The whole method did well on five scenes. The steps were not scored separately |
| Give agents renders to check, real measurements to work from and tests to pass. General modeling advice alone does little | [AgentReconArena](https://arxiv.org/html/2612.15179), partly read | On 8 real scenes, general instructions scored 0.608 against 0.607 without. A render check scored 0.711 and reference geometry 0.710. One run each |
| Tell shape, material and light errors apart with a test for each symptom | [Artisan3D](https://arxiv.org/html/2612.14445), partly read | Removing its skills lowered image quality from 16.78 to 15.89 dB. Removing the planning step cost more. The skills were tuned on scenes kept out of the scoring |
| Test skill changes on tasks not used to write them. A revision can make things worse | [EvoSkill3D](https://arxiv.org/html/2611.38648), partly read | Learned skills helped two models on similar new tasks. On harder ones they helped one and slightly hurt the other. One run each |
| Judge pairs blind and in both orders. Fix the exposure first, so that it cannot hide a mistake | [SceneAnything](https://arxiv.org/html/2611.25340v1), read, with its supplement | Shown two identical renders, AI judges still chose one in 61 of 66 tries, mostly the right-hand one. All 18 judgements of plants went to the richer background, and reversed once both had the same one. The effect of judging on the final scenes was not tested separately |
| Place an object from where it touches a surface already measured, or from its top at a known height | [SceneAnything supplement](https://research.nvidia.com/labs/rtr/project/sceneanything/supplementary.pdf) | Described, not tested separately. Two of our own runs worked out the same thing |
| Overlap pictures and move between shots | [COLMAP tutorial](https://colmap.github.io/tutorial.html) | Official advice |

Most of this work builds new scenes in Blender. Applying it to improving a hand-built web scene is a reasonable guess that each project should test.

## Other skills reviewed

Read for ideas, not installed or run. Nothing was copied from them.

| Skill | Licence | What it does well |
| --- | --- | --- |
| [SceneProof](https://github.com/ReyJ94/SceneProof) | MIT | Separates "the command ran" from "it looks right". Works from cheap checks to costly ones |
| [img2threejs](https://github.com/hoainho/img2threejs) | Apache 2.0 | One object from one photo. Marks everything as observed, inferred or unknown, and caps corrections. Also puts photo pixels on a model after removing the light in them, with more care than `scene straighten`. Its many gates suit single objects more than rooms |
| [threejs-object-sculptor](https://github.com/linegel/threejs-complete-set-of-skill) | ISC | Lists the features that make an object recognizable and sends each mismatch to one cause |
| [blender-skills](https://github.com/EL4CTEO/blender-skills) | MIT | Ready checks for clothing and meshes. Publishes a with and without comparison, including failures |
| [Scenario skills](https://github.com/scenario-labs/skills) | MIT | Blender 5.2 pitfalls that were run and confirmed. Parts of the set need a paid service |
| [OpenSceneAnything](https://github.com/rohanarun/OpenSceneAnything) | Apache 2.0 | A program, not a skill, written from the SceneAnything paper in one day by Claude. Clear about what is untested. Has a readable blind judge and [a camera solver](https://github.com/rohanarun/OpenSceneAnything/blob/main/osa/pivot.py) for video that only turns. Like the paper, it passes gaps up to 3 cm as touching, which is too loose for a small room |

None of the parts read covers a whole explorable room built from several photos and tape measurements. None of them mentions cloth breaking into many light map pieces, which came from our own runs. Each repository holds more than was read.

## Tools

| Tool | Good for | Limits |
| --- | --- | --- |
| [Blender](https://www.blender.org/) | Cloth, sculpting, cleanup, baking. Runs from a script without its window | A large install. Settings change between versions |
| [COLMAP](https://colmap.github.io/) | Camera positions from many photos or video frames. Available in Homebrew | Dense models need an NVIDIA GPU. The result has no real scale until you add one |
| [GeoCalib](https://github.com/cvg/GeoCalib) | Lens and tilt from one photo. The example runs without a GPU | No position or size |
| [MapAnything](https://github.com/facebookresearch/map-anything), [Depth Anything 3](https://github.com/ByteDance-Seed/Depth-Anything-3) | Cameras and depth in metres from a few photos | Mac support is not documented. Some weights are non-commercial |
| [MoGe](https://github.com/microsoft/MoGe) | Depth from one photo | Version 3 does not support macOS. Weights are non-commercial |
| [SAM 3D Objects](https://github.com/facebookresearch/sam-3d-objects) | A mesh from one photo of a cluttered room | Hidden sides are invented. Objects may float or overlap. Needs a strong GPU |
| Apple RoomPlan | Walls, openings and large furniture from an iPhone or iPad Pro with LiDAR | Accuracy claims of a few centimetres come mostly from vendors. Mirrors and glass confuse it |
| [SceneProof](https://github.com/ReyJ94/SceneProof) | Outline overlays and difference pictures for Three.js | A young community project. Not tried |

Three.js has no built-in light map that keeps the direction of light, so bump and normal maps on a surface lit only by a light map do almost nothing.
