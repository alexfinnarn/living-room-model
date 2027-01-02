# Cat furniture to try out

Ideas for furniture, drawn in the room before anything is built. Pick one at the top right of the page, or open it with `#cat=behind` in the address. An idea is lit roughly and casts no shadows, because it is not in the baked light.

## Behind the couch

Two perches with a bridge between them, standing on their own behind the couch. Nothing is fixed to the wall.

| Part        | Size                               | How it stands                                                               |
| ----------- | ---------------------------------- | --------------------------------------------------------------------------- |
| Ramp        | A 2x4 laid flat, 5 ft long, at 41° | Starts on the floor beside the end table and climbs behind it and the couch |
| Three posts | 2x4s, 4 ft 9 in and 5 ft 9 in      | Stand on the floor in the gap. The ramp braces the first                    |
| Two decks   | 43 × 9 in and 20 × 9 in            | Rest on the couch back, 42 in up. This is where it gets wider               |
| Low perch   | 20 × 14 in, 59 in up               | Left of the window, on a post, three short legs and a small brace           |
| Bridge      | A 2x8, 4 ft long, rising 11 in     | From two legs on the deck to the high perch, across the window              |
| High perch  | 20 × 14 in, 71 in up               | In the corner past the window, on two posts and two legs                    |

A model cat walks from the floor to the deck without a jump. There she comes up through a 14 in space, and turns left into the low perch or right along the bridge to the high one. Her highest hop is about 17 in. [cat.test.js](../tests/cat.test.js) sends her around it after every change.

What decided the shape:

- **The ramp has to be up by the window.** The trim and blinds stick out into the gap, so the ramp must be over the couch back before they start. That is why it is as steep as 41°.
- **5 in is just enough.** A 2x4 fits. A 2x6 is 5½ in, so the couch would have to come out about 1 in. Pulling it out would also give the cat more room.
- **The bridge stops short of the low perch.** Run all the way, it would cover the only way up. She hops the space instead.
- **A bracket can get in the way.** A long one under the perch stood where her head comes up, so the brace is short.

Check these before building:

- The depth of the window sill behind the couch, and the 5 in space between the end table and the speaker, where she gets on. The model guesses both.
- Whether she fits. She has to bend around the corner behind the end table, which the model cat does not test.
- Whether it is steady. The test only checks that each perch balances over its legs and posts. It says nothing about strength, or about a cat landing hard. The decks also rest on soft cushions, and the posts and the two halves may need tying together.
- How much of the window you mind covering. The bridge crosses it at head height.

## The model cat

| Cat                      | Value        | From                                                                                                                                                                                    |
| ------------------------ | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Width                    | 12 cm        | The smaller side of the [opening of a cat flap](https://lalunapetcare.freshdesk.com/support/solutions/articles/51000179000-sureflap-cat-pet-door-dimensions-) for small to average cats |
| Height                   | 30 cm        | **Guess**, from a [shoulder height of 23 to 25 cm](https://www.wikipedia.com/wiki/Cat)                                                                                                  |
| Highest hop              | 61 cm        | The most that one [buying guide](https://gadgetsfeed.com/?p=114594) suggests between shelves. It prefers 30 to 40 cm                                                                    |
| Longest jump, step, lean | 90, 10, 3 cm | **Guess**                                                                                                                                                                               |

These were read in search summaries, not checked at the source, apart from the cat flap and the buying guide. She is an upright box without a length. [walker.js](../tests/walker.js) explains the rest. It can take other animals.
