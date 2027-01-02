# The shipping container

A model of a 40 ft high-cube container as it stands today, with options to switch on and off. It shares this repository's build and tests with the living room, and nothing else.

Run `npm run dev` and open http://127.0.0.1:5173/container/, or build and open dist/Container.html. The address names the options, so `#finish=vinyl&color=sage&boards=vertical&coop=on&light=sunny` is a link to one exact combination.

## Files

- src/container/dimensions.js has every size, grouped by where it came from.
- today.js builds the container as it is. options.js adds siding, paint and the coop. Options may cut holes in the steel and paint changes its color, but nothing else is ever edited, and tests check that.
- estimate.js works out light reflectance, paint and vinyl.
- sheet.js folds ridged steel, lap siding and roof metal from a profile, and cuts openings.
- site.js has the ground, barn, trees and sky. scene.js joins it all and says where people can walk. main.js handles the page.
- textures holds the four walls, flattened from the photos to true scale, with a plywood and a grass sample. The photos and videos themselves are not in the repository.

To add a color, add a line to `color` in `choices` in options.js. Its reflectance and the estimates follow.

## Sizes

| Size | Value | From |
| --- | --- | --- |
| Outside length, width, height | 12.192 × 2.438 × 2.896 m | Standard for code 45G1, painted on the container. The photos fit it, but no tape has confirmed it |
| Roof | 2 ft high at the center, 2x4 rafters, 1x4 purlins, 3 × 5 ft metal panels, metal ridge cap | Alex |
| Roof slope and overhang | 22° and 0.3 m past each end | Photos. They agree with the 2 ft rise and 5 ft panels |
| Rafter spacing | 2 ft | Photos |
| Ridges on the long sides | 42, every 0.278 m | Photos give 0.278 to 0.281 |
| Ridge depth | 36 mm on the sides, 45 mm on the end | Standard, **guess** for the end |
| Glass door, with trim | 0.965 × 2.09 m, so probably a 32 in door | Two photos and the video |
| Windows, with frame | 0.96 × 0.645 m, 1.53 m up | Two photos each |
| How far the door and windows stand out | About 0.10 m | Two photos each |
| Gap under each corner | 0 to 0.17 m | Photos, roughly |
| Purlins per slope, ridge cap width, inside floor height | 4, 0.15 m, 0.17 m | **Guess** |
| Where siding sits | 3.5 in off the ridges | **Guess**. With vinyl over a 2x4, siding comes out level with the door and windows |
| Everything in the coop | | A proposal |

The walls sit within about 5 cm of the photos. Distant ends are less certain than near ones.

## Colors and materials

**Light reflectance (LRV)** is the percentage of visible light a color sends back, from 0 for black to 100 for white. Paint makers measure it from a sample. Here it is worked out from the screen color, so expect a few points of difference.

| Color | Screen color | LRV |
| --- | --- | --- |
| White | #e8e8e3 | 80 |
| Cream | #d9ccab | 61 |
| Sage | #8d9a82 | 30 |
| Slate blue | #5d7080 | 15 |
| Green, chosen by Alex | #0b7245 | 13 |
| Barn red | #7d2b24 | 6 |

The estimates come from the modeled sizes, and tests compare them with the surfaces in the model. Both add 10% for waste.

| | Amount | How |
| --- | --- | --- |
| Steel to paint | 940 sq ft | Both long sides, the plain end and the cargo doors, following the ridges. The doors count as flat, and the lock rods, roof and wood are left out |
| Paint | 7 to 11 gallons | Two coats at 190 to 315 sq ft per gallon, from the [data sheet of one direct-to-metal paint](https://www.nwl.com/wp-content/uploads/pdf/metalastic-dtm-data-sheet.pdf). [A thicker one](https://www.lakeroland.org/wp-content/uploads/2021/12/LRNC-Container-Paint-Data-Sheet.pdf) covers 80 to 140, and may need only one coat |
| Wall to side | 820 sq ft | Both long sides, the plain end with its gable, and the gable over the cargo doors. Openings are left in, as the [siding worksheet](https://polymericexteriors.org/wp-content/uploads/2016/01/vinyl-siding-estimating-worksheet.pdf) does |
| Vinyl | 10 squares | A square is 100 sq ft |
| Trim, 12 ft pieces | 9 starter strip, 14 J-channel, 4 corner posts | Lap boards without the coop. Vertical boards take 22 J-channel and no starter strip |

Not counted: primer or rust treatment, 2x4s, backing behind the vinyl, house wrap and nails. Check the coverage on the can, and the piece lengths of the siding, before buying.

## Inventory

| Part | Count | Held up by |
| --- | --- | --- |
| Corner posts | 4 | Blocks or soil |
| Lock rods, hinges on the cargo doors | 4, 8 | Cargo doors and posts |
| Glass door, sliding windows | 1, 2 | Wooden boxes through the wall |
| Rafter pairs | 21, and one at each end of the roof | Plates along the top of the long sides |
| Steel angles on the ridges | 53 | Ridges. Some on the far ends may be missing |
| Base boards | Door side and plain end only | Angles |

Left out: everything stored inside, the spray foam, the straw, and the loose blocks.

## How the cameras were found

`scene measure` solved each outside photo from the corners of the container. Three photos gave the lens separately as 1585, 1586 and 1616 px, which supports the standard size. The lens was then fixed at 1592 px. Renders from the same places line up with the photos.

| Photo | Position x, y, z | Yaw, pitch, roll |
| --- | --- | --- |
| Door side and cargo doors | 8.100, 1.817, 4.268 | 0.795, −0.007, 0.032 |
| Cargo doors | 9.682, 1.691, −0.560 | 1.680, 0.067, −0.011 |
| Window side and cargo doors | 8.194, 1.520, −4.150 | 2.273, 0.024, −0.010 |
| Window side and plain end | −8.289, 1.249, −4.093 | −2.235, 0.088, 0.062 |
| Plain end | −10.973, 1.656, −0.082 | −1.643, 0.081, −0.005 |
| Door side and plain end | −7.515, 2.086, 5.324 | −0.792, −0.124, 0.043 |

## What would improve it most

1. **Ridge depth and how siding will be framed.** This sets how far siding stands out at every corner and opening.
2. **Which way the cargo doors face.** The sunny light is a guess from the patches of sun inside.
3. **A tape along the outside length, width and height,** and the door and window frames.
4. **Ground height at each corner,** for the hatch ramp and the run.

The model shows looks, fit and rough amounts. It does not show whether a cut wall is strong enough, whether water stays out, or whether the floor is safe for hens. Container floors are often treated with pesticide, so check the data plate on the cargo doors.
