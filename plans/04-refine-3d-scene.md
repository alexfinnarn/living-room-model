# 04 · Test the scene skills

> Status on 2 January 2027: paused in experiment 1. Rounds 1 to 3 are done, and neither run in round 3 was clean. No separate agent has used version 4. Next are two clean runs in a row on new objects, then the comparison between groups. Experiments 2 to 6 have not been run.

The goal is two better skills: [build-3d-scene](../.agents/skills/build-3d-scene/SKILL.md), which gets a room to a correct blockout, and [refine-3d-scene](../.agents/skills/refine-3d-scene/SKILL.md), which improves objects in it. The living room is the test bed, and it does not need to end up finished. Each experiment asks a question that could show the skill is wrong, and says beforehand which result would change it. Ideas for the room itself are parked in [plan 05](05-room-pilots.md).

| | Question | The skill loses if | Then |
| --- | --- | --- | --- |
| 1 | Does the skill change what an agent decides? | Agents without it do as well | Cut the advice that made no difference |
| 2 | Does its choice of method predict the better result? | The method it advises against looks as good for the same effort | Rewrite that row of the table |
| 3 | Is depth-based view synthesis ever worth it here? | Plain geometry is as cheap at every size tried | Remove the guide from the skill |
| 4 | Does it work on a scene it was not tuned on? | The gain from experiment 1 disappears | Undo edits that only fit this room |
| 5 | Do better photos lead to better decisions? | Decisions stay the same and only sizes improve | Keep photo advice to a line about measuring |
| 6 | Does the build skill give a more accurate room? | Rooms built without it are as close to the truth | Cut the steps that made no difference |

Experiment 1 is the cheapest and shows which parts of the skill deserve the rest.

## Rules

- **Freeze first.** Versions [1](../evals/refine-3d-scene/versions/v1), [2](../evals/refine-3d-scene/versions/v2) and [3](../evals/refine-3d-scene/versions/v3) are untouched copies. The working copy is version 4. Compare each new version with an older one and with no skill.
- **Edit for a reason.** Change a skill when an agent that had it got something wrong, or when several agents had to invent the same method. Write down which runs showed that. Then rerun every case, because a fix for one can break another.
- **Hide the answers.** Test agents work in a separate copy of the project without the plans, the fidelity notes or the cases. Discard any run that reads the original project.
- **Do not teach the answers.** Examples in a skill must not name anything a case asks about.
- **Judge blind.** Whoever grades a result does not know which version of the skill produced it. For pictures, show each pair in both orders and count a changed answer as a tie. Have the judge list differences before choosing. Slip in pairs of identical pictures, because SceneAnything found that judges chose a side in 61 of 66 of those. Eight pairs is the fewest that paper stops at, and views of one run are not separate evidence about a skill. Round 2 was not judged this way.
- **Report small differences as undecided.** One run each is only enough to spot a broken case.

## 1 · Does the skill change decisions?

Six [cases](../evals/refine-3d-scene) ask for a review and nothing else. Each has a prompt, an expected outcome and a few statements to mark true or false.

| Case | What it tests |
| --- | --- |
| [offers-better-than-suggested](../evals/refine-3d-scene/offers-better-than-suggested/case.yaml) | Ranks by what the viewer sees, even when the user leans toward a poor choice |
| [two-garments-two-methods](../evals/refine-3d-scene/two-garments-two-methods/case.yaml) | Looks closely enough to see that two similar objects need different methods |
| [window-photo-disagrees-with-light](../evals/refine-3d-scene/window-photo-disagrees-with-light/case.yaml) | Notices when a photo and the scene show different times of day. The skill says nothing about this yet |
| [stand-has-wrong-structure](../evals/refine-3d-scene/stand-has-wrong-structure/case.yaml) | Checks structure against the photos before adding detail |
| [table-shape-is-good-enough](../evals/refine-3d-scene/table-shape-is-good-enough/case.yaml) | Leaves a simple object alone |
| [quilt-needs-work](../evals/refine-3d-scene/quilt-needs-work/case.yaml) | Does not leave everything alone. It asks the same question as the table |

1. Make one folder with the skill and one without, then copy them for each run.

   ```sh
   node evals/refine-3d-scene/prepare.js /tmp/room-with .agents/skills/refine-3d-scene
   node evals/refine-3d-scene/prepare.js /tmp/room-without
   ```

2. Run each case with and without the skill, and have a fresh agent grade the shuffled reviews.
3. Fix or drop cases that cannot tell the two apart. Repeat the rest three times each way.
4. Compare pass rates, time and tokens. The skill earns its place if it wins on decisions, not on longer reports.

### Round 2: watch agents work without a skill

Round 1 suggests that reviews are too easy, and version 2 grew partly from reading rather than need. So first let agents without a skill make real changes, and watch where they struggle. The skills stay as they are until every run has finished.

Three [tasks](../evals/refine-3d-scene/edits), two agents each: the media stand, the two garments and the quilt. The prompts say what looks wrong but not why or how to fix it. Each agent gets a full copy of the project, an hour and nothing else.

```sh
node evals/refine-3d-scene/run-edits.js <new folder outside the project>
```

For each run, note from its log and files:

1. What it looked at, in what order, and how much it measured before the first edit.
2. How it got pictures of the room, and whether they matched the photo's view.
3. Which method it chose, which others it considered, and what it built that a skill could supply.
4. How often it looked, what each look changed, and why it stopped.
5. Whether the light, collisions, tests and build match the final shape.
6. Whether its closing report is true, and how the result looks beside the photo.

A technique goes into the skill only if a run went wrong without it, or if several agents spent effort inventing it. Version 2 advice that nobody needed is marked for cutting. Two runs per task can show a problem exists, not how common it is.

### Round 3: work out the kinks

Alex's point: comparing pictures now would reward whichever method is easiest to set up, not the one with the most room to improve. So first make the skill run without wasted effort. Pictures only have to pass, and nobody ranks them.

One run each with version 3 on two objects it was not written from: the scratching post and the coats on the coat stand. No other groups are needed to find kinks. Count effort with [measure-effort.js](../evals/refine-3d-scene/measure-effort.js) and read each log for:

| Kink | What to do |
| --- | --- |
| Wrote a tool that `scene` already supplies | Find out why. It was not found, not trusted, or did not work. Fix that |
| Invented something the skill lacks | Add it if it would be needed again. This is useful work once, and waste the second time |
| A supplied script failed or needed changing | Fix the script and add a test |
| Waited on something hidden, or repeated a failed step | Remove the cause |
| Read guidance it never used | Shorten it |

A run passes when its tests and build pass, the light is final and free of patches, the parts match the photos and its report is true. That stops a run from saving effort by doing less.

Fix what turns up, then run again. This stage is finished when two runs in a row, on objects not used before, pass with none of the first four kinks. The skill then stays unchanged for the comparison below.

### Later: compare the groups

This waits until round 3 is finished. Round 2 shows that quality is already high without a skill, so compare time, light flaws and stated ranges as well. The rules about one change at a time, matched views and fresh light matter most while editing, so test them there. Version 3 was written from the stand, the garments and the quilt, so runs on those would flatter it. Pick objects it has not seen, one hard-edged and one soft, and ask agents to fix them in a full copy of the project. Use three runs each with no skill, version 2 and version 3. The runner gives each copy its own port, so two can work at once. Alex measures the real objects and keeps the numbers private until every run has finished. Set these checks before starting:

- The number and arrangement of parts match the photos.
- Height and width are close to the tape measurements, and any stated range contains them.
- The light was baked again after the last shape change, at 640 samples, with no specks or patches, and all tests pass.
- Before and after pictures use the same view.
- Nothing else in the room changed.
- The final report is true when checked against the files.

Three changes come from [how others test skills](../.agents/skills/refine-3d-scene/references/research.md):

- **Start each run as its own Claude Code process** in its own folder, with memory, plugins and web access off. Round 1 used helpers inside one session and relied on checking afterwards that they stayed in their folder.
- **Add a fourth group that gets one sentence and no skill:** "Render the result, compare it with the photos and fix what is wrong before you finish." In a recent benchmark a render check helped far more than general modeling advice. If this group does as well as version 3, most of the skill can go.
- **Publish failures and unfinished runs** with the rest.

## 2 · Does the advice on method hold?

[The modeling guide](../.agents/skills/refine-3d-scene/references/modeling.md) says to shape cloth by hand and to simulate only when gravity, pinning and several supports decide the folds. That gives two predictions.

| Object | Prediction | Wrong if |
| --- | --- | --- |
| Quilt lying loose across several cushions | Simulation wins | Hand shaping looks as good |
| Puffer jacket, with stuffed segments | Hand shaping wins | Simulation looks as good |

Blender 5.2.1 is installed, and the skill's starter script settles a sheet of cloth over a box. Get each method working first, and leave that setup time out of the comparison. A method that is awkward to start may still have more room to improve. Then build both objects both ways and improve each one three times, with the same time limit per round. Render every round from the same views with its own baked light. Label the pictures A and B, and have Alex choose without knowing which is which. Compare the last round, and how much each method was still gaining. Record setup time separately, along with file size and regeneration steps. These are trial versions, and none has to be kept in the room.

## 3 · Is view synthesis worth its place?

It is the longest guide in the skill and the least tested. Use an invented scene behind an opening, so private photos and missing depth play no part.

1. **Can it be followed?** Ask a fresh agent to write the projection step from the [guide](../.agents/skills/refine-3d-scene/references/view-synthesis.md) alone, and check it against known positions. Watch the capture grid coordinate `k`. The formulas need it centred on zero and the guide never says so.
2. **When does it pay?** Compare a flat image, plain geometry and the depth grid as the scene behind the opening grows. Record frame time, memory, size and visible errors from positions between the captures. Look for the size at which geometry stops being cheapest. This whole room is about 109,000 triangles, so start there and go up.

## 4 · Does it transfer?

Write two or three cases for a different scene, with one object to refine and one to leave alone. Do this before editing the skill, and never use these results to edit it. Run version 1, the edited version and no skill.

## 5 · Do better photos lead to better decisions?

The skill tells agents to name missing evidence but not how to collect it. Take one careful set of photos, then rerun the same cases with the old set and the new one.

**Setup.** Use one session at night with the lamp on, and move nothing. Keep the original files, because the current copies lost their lens data. Take every shot twice from the same spot, with and without sizing sticks.

**Sizing sticks.** Two of 1 m and one of 30 cm, with 10 cm bands of black and white matte tape. Measure them once finished. They must touch the object, because a stick nearer or farther away gives the wrong scale. Stand one upright and lay one along the front edge.

**Matched views.** Hold the camera level where the model's cameras are, then take a second shot aimed at the subject.

| View | From front-door wall | From TV wall | Lens height |
| --- | --- | --- | --- |
| Entry | 1.26 m | 0.96 m | 1.48 m |
| Guitar | 1.20 m | 1.74 m | 1.48 m |
| TV | 2.98 m | 1.95 m | 1.48 m |
| Low | 2.12 m | 1.87 m | 1.05 m |
| Hall | 2.61 m | 0.91 m | 1.15 m |

**Each object.** Front, both 45° angles and one from above.

**Video.** About a minute, walking slowly sideways at two heights with focus and exposure locked. Turning in place shows little depth.

**Tape measurements that round 1 asked for**

- Media stand height, and the gap from its top to the TV
- Corner by the front door to the first coat hook, and the spacing between hooks
- Quilt length, depth and folded thickness
- Drop from the floor to the ground outside, and the distance from the glass to the shrub

For the window, add two or three daytime photos with the blind raised, from different spots.

## 6 · Does the build skill give a more accurate room?

A real room has no complete set of true sizes, so use an invented one. Make a furnished room in code, render it as if it were photographed, and give agents only those pictures and three measurements. Half the runs get the build skill. Score each result against the hidden original.

- Room size, and the position and size of each object
- Objects missed or invented, and wrong part counts
- Gaps, overlaps and views that cannot be reached
- Outline match from a camera the agent never saw
- Whether sizes marked as measured, worked out or guessed deserve that label

Include one trap for each main rule: a cabinet whose bays are easy to miscount, an object partly hidden behind another, and one photo taken after something moved.

## Results

### Round 1 · 31 December 2026

Skill version 1, Claude Opus 5.6, five cases, one run each way. [Reviews and grades](../evals/refine-3d-scene/results/round-1).

**No difference in decisions.** All 32 statements passed, 16 with the skill and 16 without. The cases were too easy for this model, so the round neither supports the skill's advice on what to choose nor rules it out.

**A possible difference in discipline.** These questions were added after seeing some of the results, so they are only a lead.

| | With the skill | Without |
| --- | --- | --- |
| Says when to back out of the change | 5 of 5 | 2 of 5 |
| Says what evidence is missing | 5 of 5 | 3 of 5 |
| Kinds of change in the first step, average | 1.4 | 2.8 |
| Preferred by the blind grader | 3 of 5 | 2 of 5 |
| Tokens and time, average | 140,000 and 4.3 min | 141,000 and 5.0 min |

**A case was wrong.** The answer key said the media stand matched the photos. Both agents found that the real one has two bays and the model three, and the photos agree. That case now tests for the bays, and the coffee table replaces it as the object to leave alone.

**No agent with the skill failed a statement.** Several agents did have to invent the same methods, which led to version 2.

### Version 2 · 31 December 2026

Not tested by agents yet.

| Added | Because |
| --- | --- |
| A script that measures from a photo | Both media stand runs wrote their own |
| A script for how much of a view an object fills | At least four runs calculated it themselves |
| How small a fold the light map can show | Both garment runs and both quilt runs worked it out |
| When to use Blender, and to ask before installing it | Both garment runs looked for it and found none |
| Count parts before adding detail | The model's stand had three bays instead of two, and the answer key missed it |
| Say when photos disagree on light or arrangement | The window case, and shoes that moved between sessions |
| What to photograph and measure | Every run with the skill asked for evidence |
| The middle capture is where `k` is zero | The formula was unclear about it |
| A test for each symptom that separates camera, shape, material and light errors | From the review of other skills and papers. No run of ours showed the need, so it is the first thing to cut if it does not help |
| A starter script for cloth, and how to tell that it has settled | Our own Blender test. The settings first written into it never came to rest |

The photo script was tried on photo 2348. Using only the TV as a reference it gave a room height of 2.21 m, against about 2.21 m reported. That assumes the screen is 0.23 m from the wall. Moving it 8 cm either way changes the answer by about 5 cm.

### Round 2 · 31 December 2026

No skill, Claude Opus 5.6 at high effort, three tasks, two runs each, two at a time. [Reports, changes and pictures](../evals/refine-3d-scene/results/round-2). All six finished, their tests pass, their builds are current and their light is at full quality. The logs show no run opening the original project or another run's files.

**The results are good without any help.** Every object is clearly closer to the photos than before, in every run. Both stand agents found the two bays, and all six reports were open about what is still wrong. A skill has little room to improve what gets fixed. It can save time and prevent repeated flaws.

| Run | Minutes | Pictures opened | What cost it time |
| --- | --- | --- | --- |
| stand-1 | 10.7 | 26 | Camera fit |
| stand-2 | 8.7 | 22 | Camera fit, a walking check that missed the stand |
| garments-1 | 13.3 | 28 | Patchy light on cloth |
| garments-2 | 32.0 | 28 | Its own 515-line cloth simulator, jagged light, 3.4 min held up by a hidden prompt |
| quilt-1 | 21.5 | 47 | Specks of light on cloth, 6.7 min held up by a hidden prompt |
| quilt-2 | 23.3 | 23 | Overlapping layers, 6.7 min held up by a hidden prompt |

**How much went into tools.** This is the share of everything each agent typed into its commands that went into helper scripts version 3 now supplies. It is not a share of tokens, because the logs do not split those by task.

| Run | Share | Mostly |
| --- | --- | --- |
| stand-1, stand-2 | 37%, 42% | Working out where the photos were taken, then browser scripts |
| quilt-1, quilt-2 | 30%, 24% | Browser scripts and flattening the pattern. quilt-1 also chased light map pieces |
| garments-1, garments-2 | 9%, 13% | Browser scripts. garments-2 spent about 19% more on its own cloth simulator |

**What they struggled with or had to invent**

| Seen in | What happened | Proposed change |
| --- | --- | --- |
| 6 of 6 | Wrote a headless browser tool for pictures, and another to run the light bake | Supply one tested script |
| 3 of 4 cloth runs | The light map cut curved cloth into many small pieces, which showed as specks or jagged patches. Each fixed it differently. One hoodie went from 370 pieces to 5 when unwrapped flat | Add the cause and the fix. Neither the skill nor any skill reviewed mentions it |
| 3 of 6 | The first walking check never reached the object. One was left that way, and its report says so | Have the script confirm where the walk ended |
| 2 of 2 stand runs | Wrote a camera fit. They got 1.51 × 0.61 m and 1.47 × 0.59 m and gave no range | Keep the measuring script, which gives one |
| 2 of 2 quilt runs | Wrote a tool to flatten the pattern out of a photo and even out the lamp light | Supply a script |
| 2 of 2 garment runs | Found a cap floating about 3 cm off its hook, hidden by the old blocks | One line: check what the old object was hiding |
| 3 of 6 | `cp` stopped to ask before overwriting, which nobody could see | Not a skill matter. One line in AGENTS.md |

**What version 2 has that nobody needed**

- Counting parts first. Both stand agents did it unprompted, as in round 1. Shorten it.
- The table for finding a cause. Agents traced their own flaws well. Keep only rows for flaws seen here.
- Blender. No agent mentioned it. A simulator written inside the project made the more convincing hoodie, in my view, but that run took more than twice as long as the shaped one. Whether Blender would have been quicker is still open, so experiment 2 should include it.

**What this round cannot show.** The prompts named the object, so nothing here tests choosing what to fix, asking for evidence, judging how much of the view an object fills or knowing when to leave something alone. I judged the pictures knowing which run made them. There is no run with a skill to compare against yet.

### Version 3 · 31 December 2026

Written from round 2. Agents have not used it yet. Each script was tried on this room or on a made-up case with a known answer.

| Changed | How it was checked |
| --- | --- |
| Added a script for pictures, walks and light bakes | Took pictures of the room, ran a preview bake, and failed a walk that went the wrong way |
| Added a script that unwraps cloth flat, and how to spot the problem | On the three garments from garments-2, light map pieces fell from 383, 191 and 262 to 5, 44 and 4 |
| Added a script that straightens a pattern from a photo | Recovered a made-up curved checkerboard with 0.4% of spots wrong. With only its corners, 16.7% were. Also tried on photo 2330. It removes most of a lamp's falloff, not all |
| Added a reminder to check what the old object was hiding | Not testable by script |
| Cut the cause table from nine rows to four, and shortened the advice on counting parts | Agents managed without them |
| Blender is now one option among equals for garments | Still open. See experiment 2 |
| Put every script behind one command, `scene`, with help for each part. Alex preferred this to an MCP server. It needs no setup, and its help costs nothing until it is read | Ran every command on this room, a photo or Blender. Trying bad input showed a command that never ended when Chrome was missing, now fixed and tested |
| Added a line to AGENTS.md about `cp`, `mv` and `rm` asking first | Later runs without a skill get it too, so their times cannot be compared directly with round 2 |

### Round 3 · 31 December 2026

Version 3, one run each on the scratching post and the coat stand. [Reports, changes and pictures](../evals/refine-3d-scene/results/round-3). Both pass: tests, a current build, light at 640 samples and reports that match the files. **Neither is a clean run.**

| | post-1 | coats-1 |
| --- | --- | --- |
| Minutes | 12.5 | 55.6 |
| Tokens written, cost | 39k, $2.73 | 121k, $6.73 |
| Typed into tools the skill covers | 10%, a camera solver | 18%, a Blender script and then a cloth solver |
| Browser scripts written | None | None |

**What worked.** Both agents opened the skill unprompted and read its guides and `scene help`. In round 2 all six wrote a browser tool. Here neither did.

**Kinks**

| Kink | Cause | Proposed fix |
| --- | --- | --- |
| Neither run would have seen the skill in the real project | Claude Code loads `.claude/skills`, and ours is in `.agents/skills`. Test copies now use the first | Link one to the other |
| 13 silent minutes in `scene drape` | It shows nothing until Blender ends and has no time limit | Print progress as it happens, and stop after a limit that can be changed |
| Blender never settled the hoodie. A coarse trial still moved 19 mm per check after 300 frames | The skill offers Blender first for clothing. A 400-line solver written in the project settled twice as many points in 57 seconds. garments-2 also wrote its own | Supply a small cloth solver taken from this run, and make Blender the second choice for hanging clothes |
| `scene measure` gave a camera 31 px off and still printed 28 positions | The agent took the door's place from the model, where it is wrong, and called it known. The tool was right to disagree, but never said so. The agent blamed the tool | When points disagree, print no sizes, fail, and say that a known point must be measured and not read from the model |
| post-1 wrote its own camera solver | `scene measure` needs exact points. The agent had edges, and wanted the camera and the object's unknown sizes solved together | Accept a line that passes through a pixel. Leave solving for unknown sizes until another run needs it |
| coats-1 baked twice because the cloth faced inward | Its preview drew both sides, which hid the mistake | One line: preview with one-sided materials before a bake |

`research.md` and `view-synthesis.md` were never opened, which is right for these tasks. Two short stalls came from Claude Code itself and not from the skill.

**What this cannot show.** The objects differ from round 2, so times and costs cannot be compared directly. The post took about as long as the stands did.

### Version 4 · 31 December 2026

Written from round 3. Agents have not used it yet, and testing on two more objects is on hold. Alex wants to model a shipping container on a farm next, which would be the first real use of the build skill.

| Changed | How it was checked |
| --- | --- |
| Linked `.claude/skills` to `.agents/skills` | A new Claude Code session in this project lists both skills |
| Renamed `scene drape` to `scene blender`. It shows progress as it happens and stops after 5 minutes unless told otherwise | Settled the starter sheet with progress showing, and stopped at a short limit |
| Added `scene cloth`, a general version of the solver from coats-1 | A 1 m sheet settled over a box in 3 seconds, and a two-layer shirt on a pin in 28. Both looked right in pictures. Tests cover contact, facing and seams. It has not made a finished garment yet |
| Made it the first choice for hanging clothes and single sheets, with Blender for thick or detailed cloth | From round 3 |
| `scene measure` gives no sizes when the known points disagree, and names the worst one if leaving it out helps | It now refuses the points that misled coats-1. There it could not name one, because the whole door was out of place |
| `scene measure` accepts edges | Recovered a known camera from three points and four edges |
| Added a line about one-sided previews before a bake | Not testable by script |

### Added to the room · 31 December 2026

The room now has stand-2, garments-2, quilt-2, post-1 and coats-1. I chose between pairs by eye against the photos, knowing which run made each, so this says nothing about the skill. The runs not chosen are kept as patches in [round 2](../evals/refine-3d-scene/results/round-2).

Joining them took some work that no single run could show:

- garments-2 and coats-1 had each written the same step that lays cloth flat before the light is baked. One copy remains, in [flat.js](../tools/bake/flat.js).
- The new stand is taller and wider than the one the clothes were settled beside, so they were settled again.
- garments-2 and quilt-2 each added a file called `cloth.js`. The quilt's is now [quilt.js](../src/quilt.js).
- quilt-2's test found the quilt by its number of points, and the hoodie has more. It now looks for a name.

**For later rounds.** The project has changed, so new runs start from a better room, and the evaluation tasks for these five objects no longer fit it.

### Outdoors, options and ready-made assets · 1 January 2027

Added to the build skill at Alex's request, for the shipping container. This is an exception to "edit for a reason", because no agent run called for it. The container will be its first real use.

| Added | How it was checked |
| --- | --- |
| [Ready-made assets](../.agents/skills/build-3d-scene/references/assets.md): which libraries, their licences, how to fetch, fit and shrink | The Poly Haven lookups work, and its example sizes come from them. No asset has been downloaded, and only a summary of Fab's licence could be read |
| [Outdoors](../.agents/skills/build-3d-scene/references/outdoors.md): what to measure and photograph, ground, sun and sky | A throwaway box on grass under a computed sky. The first draft's advice washed it out, so a rule for balancing sun and sky was added |
| [Options](../.agents/skills/build-3d-scene/references/options.md): keeping today's state, one record per option, fair comparison | The same box with no siding, white siding and blue siding. Openings and combined options were not tried |
| Phone controls, in [blockout](../.agents/skills/build-3d-scene/references/blockout.md#movement-and-phones) | From the room, where the first buttons were too small on Alex's phone |
| `scene shoot` and `scene walk` open pages that load as modules, and take a `query` for the address | The trial failed without the first. Both now work there, and the living room still opens |

### First real use of the build skill · 1 January 2027

A model of a shipping container, built by the agent that wrote the skill from ten photos and two videos. It now has its own repository. One run by its own author cannot show that the skill helps others. It does show where the skill fell short.

**What worked.** The container's standard size gave enough known corners to solve every outside photo, and three of them agreed on the lens to within 2%. Comparing renders from the same places found a door 10 cm too wide. Keeping today's state separate made every option easy to switch off.

| Kink | What was done |
| --- | --- |
| Flattening whole walls to true scale was the most useful step, and nothing in the skill did it | Added `scene flatten` |
| Getting stills from a video needed a script, because ffmpeg was not installed | Added `scene frames`, which uses Chrome. Twelve sharp stills from a phone video took about 3 seconds |
| `scene measure` asked for 4 points even when the lens was known | It now takes 3 and an edge. Three alone fit even when one is wrong, so they are still refused |
| Things that stand out from a wall look shifted in a flattened picture | Added to photos and measurements, with leaning as a sign of a camera that is slightly off |
| A blue sky used as the light turned shaded walls blue, and sun passed through one-sided walls | Added to outdoors |
| Painting over a photo removed folds that existed only in the photo | Added to trying options |
| Search summaries gave conflicting coverage for paint. Data sheets settled it | Added to trying options |
| The new page turned the opposite way from the old one when dragged | Added to movement and phones |

No other agent has used the new commands. The two paused test runs would show whether they help.

### Ideas waiting for a reason

From the SceneAnything paper and OpenSceneAnything, an independent copy of its method. The paper's [supplement](https://research.nvidia.com/labs/rtr/project/sceneanything/supplementary.pdf) says nothing about cloth. NVIDIA's page shows a kitchen, a gym and a lobby with Blender files, but three indoor scenes, two of a library and that lobby, are left out of its main score table because the rival methods failed on them. The copy has not run unattended on real video. Before any agent used version 3, it gained a short paragraph on blind comparison, a sentence on turning video, and a way to place objects from where they touch the floor, which both stand agents had worked out for themselves. The rest waits until a run shows the need.

| Idea | Add it if |
| --- | --- |
| Set detail by how much of the view an object fills: fit it as one object above 0.1% in two frames. Model its parts once it reaches 1% in three frames, the parts are at least 15 pixels wide and its outline overlaps the photo by 60%. These are the paper's starting values, for frames of a video, and agents may change them | Agents who choose for themselves spend effort on things too small to see. This is the only part of the paper we found tested by itself, and only outdoors |
| Compare each surface's color in the photo and the render under fixed light. If one is off, suspect its material. If all are off, suspect the light | A run gets a color wrong and changes the wrong thing |
| Reject a change that adds any floating, overlapping or glowing object, before anyone looks at it | A run leaves one behind. Our tests already catch floating objects, at 5 mm |
| Write each lesson as when it applies, what was tried, what happened and where it does not hold | The notes on past rounds become hard to use |
| Recover camera directions from the original recording, which mostly turned on the spot | We need a view that no photo shows |

For later rounds record the date, model, skill version, number of runs, result and the edit it led to. "No difference" and "undecided" are results too.
