// Deterministic Park–Miller PRNG so procedural canvas textures render
// identically across loads and screenshots.
export function createRandom(seed = 1) {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}
