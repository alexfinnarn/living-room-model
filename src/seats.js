// What someone may sit on. Shapes alone cannot tell a couch from a stack of boxes.
import { ottoman, sx, sz } from "./dimensions.js";

// Whether a spot in metres is a seat, and whether that seat has a back.
export function seatAt(x, z) {
  if (
    Math.abs(x - ottoman.x * sx) < ottoman.width / 2 &&
    Math.abs(z - ottoman.z * sz) < ottoman.depth / 2
  )
    return { back: false };
  // The sectional runs along the window wall and then the right wall.
  return (z < -0.97 && x > -0.75) || (x > 1.35 && z < 0.1)
    ? { back: true }
    : null;
}
