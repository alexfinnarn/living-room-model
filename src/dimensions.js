// Approximate interior dimensions supplied by the occupant.
export const inch = 0.0254;
export const width = 164 * inch;
export const length = 13 * 12 * inch;
export const height = 87 * inch;
// Original plan coordinates to metres. Vertical positions already use metres.
export const sx = width / 5.1,
  sz = length / 4.4;
const diagonal = 55 * inch;
export const tvWidth = (diagonal * 16) / Math.hypot(16, 9);
export const tvHeight = (tvWidth * 9) / 16;
