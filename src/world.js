// The piazza: ground, buildings, fountain, props. Also the walkable-area rules.
export { buildWorld } from './piazza.js';

export const HALF = 36;          // walkable square is [-HALF, HALF] on x and z
export const FOUNTAIN_R = 5.2;   // nobody walks through the fountain

// Keeps a point inside the piazza and out of the fountain.
export function clampToWalkable(p, r = 0.5) {
  p.x = Math.max(-HALF + r, Math.min(HALF - r, p.x));
  p.z = Math.max(-HALF + r, Math.min(HALF - r, p.z));
  const d = Math.hypot(p.x, p.z), min = FOUNTAIN_R + r;
  if (d < min) {
    const k = d < 1e-4 ? 1 : min / d;
    if (d < 1e-4) { p.x = min; } else { p.x *= k; p.z *= k; }
  }
  return p;
}

export function randomSpot(minFromCenter = FOUNTAIN_R + 1.5) {
  let x, z;
  do { x = (Math.random() * 2 - 1) * (HALF - 2); z = (Math.random() * 2 - 1) * (HALF - 2); } while (Math.hypot(x, z) < minFromCenter);
  return { x, z };
}
