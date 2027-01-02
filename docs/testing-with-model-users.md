# Testing a model by using it

How the living room and the [shipping container](https://github.com/alexfinnarn/shipping-container-model) are tested, and how the same approach could grade scenes that agents build. It is written for both projects and for the next one.

The idea is to test a design by sending through it whoever it is for. A test that says "the hatch is 37 cm high" passes as long as nobody edits the hatch. A hen who has to get from the pasture to a nest also notices a ramp that stops short, a feed bin in the way and a door that does not shut.

## Three kinds of check

| Check | Question | Living room | Container |
| --- | --- | --- | --- |
| Measurements | Does the model match what was measured? | `dimensions.test.js`, `cat.test.js` | `container.test.js` |
| Options | Does every choice keep the basic promises? | One idea so far, in `cat.test.js` | `options.test.js` |
| Model users | Can the one it is for use it? | A cat, `cat.test.js` and `walker.js` | A hen, `hen.test.js` and `hen.js` |

They run with `npm test`, without a browser. `npm run test:browser` then checks that the built page draws and responds.

## Options

The tests read the list of options from the source instead of repeating it, so a new option is tested as soon as it exists. Every combination has to pass these:

- It changes something visible, and no two values look the same. Compare shapes and colors, not the text, because the text always names the choice.
- It adds to what exists today and alters nothing else, apart from cuts that are listed.
- Switching everything off brings today back exactly.
- Nobody can walk through anything they can see, and doors still open.
- Its facts contain no `NaN` or `undefined`, and its address opens the same combination.

What only one option must do, such as a hatch that misses the lock rods, gets a test of its own.

## Model users

A model user is a body, a few abilities and a list of things to get done.

1. **Describe the body.** Width, height, step, and the highest and longest jump. Write down the source of each number and mark guesses. Where a body size is hard to find, use the smallest opening that is known to work, such as the minimum hatch in a free-range rule or the opening of a cat flap.
2. **Turn the scene into solids.** Read the drawn geometry, not the numbers that made it. Use one box for a box, slices for a sloping board, and triangles for anything else. One box around a whole wall would fill its doorways.
3. **Explore.** Mark every place the body fits, then spread from the start by walking and by jumping. Do not give it a route. The routes it finds are the useful part.
4. **Ask about goals.** She reaches both perches. She gets in without a jump. There is room to curl up, and not just a corner to stand on.
5. **Ask for failures too.** A hen must not get out at night. A cat wider than the gap must not pass.
6. **Record a known problem as a test.** The hen cannot easily reach the upper nests. The test says so and fails when that changes, so the note cannot go stale.

### What they found

| Found | By |
| --- | --- |
| Four of eight nest boxes need a hard jump | Hen |
| The hatch is narrower than free-range guidance asks for | Looking up her size |
| A bracket stood where the cat's head comes up | Cat |
| The end table pinched the gap behind the couch by a hair | Cat |
| The cat can skip the bridge by climbing the blinds | Cat |
| The older walking tests left out the number of hens, so the fence was `NaN` and was never met | Writing the option checks |

### What they cannot tell

- Whether an animal would want to go there, or would be comfortable.
- Anything about its length. The body is an upright box, so it turns corners that a real cat has to bend around.
- Strength, wobble, or a cat landing hard.
- Anything a wrong measurement hides. The result is as good as the sizes.

## Test the tests

A test that has never failed has not shown that it works. Copy the project to a scratch folder, break one thing at a time, and check that the right test fails for the right reason. For the coop that was a low hatch, a narrow one, a steep ramp, a ramp with its top missing, a bin in the doorway, a raised perch and a door that stops short.

Two breaks went unnoticed at first. Two identical colors passed because their names differed in the text. The broken ramp passed because the hen hopped the gap, so now she also has to get in without a jump. When a break goes unnoticed, fix the test and try all the breaks again.

## Grading scenes built by agents

Proposed, not yet done. The [skill experiments](../plans/04-refine-3d-scene.md) grade written reviews and edits. A model user could grade the scene itself:

1. Give an agent a brief with someone to design for, such as a coop for 12 hens or a cat perch in a given corner. Say what they need, and not that one will be sent through.
2. Load what it built and send the model user in. The goals become pass or fail.
3. Run the option checks and the project's own tests.
4. Have a separate grader compare the agent's report with the files, without knowing which version of the skill was used.
5. Repeat with and without the skill, at least three times each, and call small differences undecided.

Agent evals belong with the skills in this repository, because they test general advice. Each model project keeps the practical tests for its own options.

## Starting in another project

1. Export a function that builds the scene for a given state and runs in Node.
2. Keep one list of options, and build the page, the address and the tests from it.
3. Copy [walker.js](../tests/walker.js). It takes any scene, body and area. `hen.js` in the container project is an earlier version, tied to the coop.
4. Name the meshes that tests ask about, such as `ramp` and `perch`.
5. Write the goals, then break things on purpose.
